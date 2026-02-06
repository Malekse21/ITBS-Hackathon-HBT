console.log("Click or Cap Background Service Worker Active");

// Message handler for extension communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Check if audit is enabled
  if (request.type === 'CHECK_AUDIT_ENABLED') {
    chrome.storage.local.get(['audit_enabled'], (result) => {
      sendResponse({ enabled: result.audit_enabled !== false }); // Default to true
    });
    return true; // Keep channel open for async response
  }
  
  // Handle screenshot capture request
  if (request.type === 'CAPTURE_VISIBLE_TAB') {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ dataUrl });
      }
    });
    return true;
  }
  
  // Get user info from storage
  if (request.type === 'GET_USER_INFO') {
    chrome.storage.local.get(['user_id'], (result) => {
      sendResponse({ userId: result.user_id || 'anonymous' });
    });
    return true;
  }

  // Handle text rephrasing via OpenRouter API
  // Handle text rephrasing via OpenRouter API
  if (request.type === 'REPHRASE_TEXT') {
     // ... (existing REPHRASE_TEXT logic kept same, just collapsing for brevity in replacer if needed, but I will include it to be safe)
    const DEFAULT_API_KEY = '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';
    
    chrome.storage.local.get(['openrouter_api_key'], async (result) => {
      const apiKey = result.openrouter_api_key || DEFAULT_API_KEY;

      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'chrome-extension://click-or-cap',
            'X-Title': 'Click or Cap Extension'
          },
          body: JSON.stringify({
            model: 'meta-llama/llama-3.2-3b-instruct:free',
            messages: [
              {
                role: 'system',
                content: 'You are a hate speech detection assistant. Rewrite text to be clean. Only return clean text.'
              },
              {
                role: 'user',
                content: `Check and clean: "${request.text}"`
              }
            ]
          })
        });
        // ... (rest of rephrase logic)
        const data = await response.json();
        const clean = data.choices?.[0]?.message?.content?.trim()?.replace(/^["']|["']$/g, '') || request.text;
        sendResponse({ success: true, text: clean });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
    });
    return true;
  }

  // Handle Image Analysis (Screenshot Audit)
  if (request.type === 'ANALYZE_IMAGE') {
    console.log('[Background] Received ANALYZE_IMAGE request');
    
    // Helper to calculate trust impact
    const calculateImpact = (data) => {
        // Average the scores to get impact. High scores are bad.
        const avg = (data.toxicity.score + (100 - data.veracity.score) + (100 - data.authenticity.score)) / 3;
        
        if (avg >= 70) return -20;
        if (avg >= 40) return -10;
        return 0;
    };

    // Helper to determine severity
    const getSeverity = (score) => {
      if (score >= 70) return 'HIGH';
      if (score >= 40) return 'MODERATE';
      return 'LOW';
    };

    (async () => {
      try {
        console.log('[Background] Sending to Local Backend...');
        
        const response = await fetch('http://localhost:8000/analyze-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
             image_data: request.image
             // Description removed as per request
          })
        });

        if (!response.ok) {
           throw new Error(`Backend Error: ${response.status}`);
        }

        const data = await response.json();
        console.log('[Background] Analysis received:', data);

        // Map Backend Response to Extension UI Format
        const result = {
          axes: {
            toxicity: { 
              score: data.toxicity.score, 
              severity: getSeverity(data.toxicity.score),
              markers: ['Hate Speech Analysis'],
              interpretation: data.toxicity.reason
            },
            veracity: { 
              score: data.veracity.score, 
              severity: getSeverity(100 - data.veracity.score), // Low veracity = High severity
              markers: ['Factuality Check'], 
              interpretation: data.veracity.reason
            },
            authenticity: { 
              score: data.authenticity.score, 
              severity: getSeverity(100 - data.authenticity.score), // Low authenticity = High severity
              markers: ['Deepfake Check'], 
              interpretation: data.authenticity.reason
            }
          },
          overall_trust_impact: calculateImpact(data),
          ysci_category: data.action === 'block' ? 'Harmful Content' : 'General Content'
        };

        sendResponse({ success: true, data: result });

      } catch (error) {
        console.error('Audit Error:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true; // Keep channel open
  }
});

// Listen for keyboard shortcut command
chrome.commands?.onCommand?.addListener((command) => {
  if (command === 'trigger-audit') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_SCREENSHOT_AUDIT' });
      }
    });
  }
});
// Inject content script on install/update/reload
chrome.runtime.onInstalled.addListener(async () => {
  console.log("Extension Installed/Updated");
  for (const cs of chrome.runtime.getManifest().content_scripts) {
    for (const tab of await chrome.tabs.query({url: cs.matches})) {
      if (tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) continue;
      chrome.scripting.executeScript({
        target: {tabId: tab.id},
        files: cs.js,
      }).catch((err) => console.log(`Injection failed for tab ${tab.id}:`, err));
    }
  }
});
