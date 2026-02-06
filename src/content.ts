/// <reference types="chrome" />
import { Filter, Config as FilterConfig, Constants as FilterConstants } from './lib/AdvancedProfanityFilter';
import UserBadWordsConfig from './lib/badWords';

// Type definitions for window global
declare global {
  interface Window {
    hasClickOrCapContentScript: boolean;
    __cocScreenshotData: string | null;
  }
}

if (window.hasClickOrCapContentScript) {
  console.log("Click or Cap Content Script already active");
} else {
  window.hasClickOrCapContentScript = true;
  console.log("Click or Cap Content Script Active (Advanced Filter)");

  // =========================================
  // CONTENT HIDER LOGIC
  // =========================================
  
  // Updated type to include 'remove'
  let hiderMode: 'sensor' | 'substitute' | 'hide' | 'off' | 'remove' = 'sensor';
  let hiderEnabled = true;
  
  // Get words from user's badWords.ts
  // @ts-ignore
  const userWords = UserBadWordsConfig._defaultWords || {};

  // Initialize Advanced Filter
  const filterConfig = new FilterConfig({
      filterMethod: FilterConstants.FILTER_METHODS.CENSOR,
      matchMethod: FilterConstants.MATCH_METHODS.PARTIAL,
      defaultSubstitution: 'censored',
      censorCharacter: '*', 
      words: userWords
  });
  
  const filter = new Filter(filterConfig);

  function updateFilterConfig() {
      // Map string mode to Filter Constants
      let method = FilterConstants.FILTER_METHODS.CENSOR;
      // Now 'remove' is valid
      if (hiderMode === 'hide' || hiderMode === 'remove') method = FilterConstants.FILTER_METHODS.REMOVE;
      else if (hiderMode === 'substitute') method = FilterConstants.FILTER_METHODS.SUBSTITUTE;
      else if (hiderMode === 'off') {
           method = FilterConstants.FILTER_METHODS.CENSOR; 
      }
      
      filter.cfg.filterMethod = method;
  }
  
  // Storage Sync
  chrome.storage.local.get(['hider_mode', 'hider_enabled'], (result) => {
    hiderMode = (result.hider_mode as any) || 'sensor';
    hiderEnabled = result.hider_enabled !== false;
    updateFilterConfig();
    processPage();
  });

  // Listen for changes
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
      if (changes.hider_mode) {
          hiderMode = (changes.hider_mode.newValue as any);
          updateFilterConfig();
      }
      if (changes.hider_enabled) {
          hiderEnabled = (changes.hider_enabled.newValue as any);
      }
      processPage();
    }
  });

  function processPage() {
    if (!hiderEnabled) return; 
    
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    
    // @ts-ignore
    const wordCount = filter.wordlist.all.length;
    console.log(`[Hider] Processing page with Advanced Filter (${wordCount} words). Method: ${filter.cfg.filterMethod}`);

    while (node = walker.nextNode()) {
      if (node.parentElement && ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT'].includes(node.parentElement.tagName)) continue;
      
      const text = node.nodeValue;
      if (!text || !text.trim()) continue;

      const newText = filter.replaceText(text);

      if (text !== newText) {
        node.nodeValue = newText;
      }
    }
  }
  
  // Observe for dynamic content changes
  const observer = new MutationObserver((_mutations) => {
    if (hiderEnabled) processPage();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // =========================================
  // HATE SPEECH CO-PILOT (Grammarly-like Assistant)
  // =========================================
  
  // FORCE ENABLE FOR TESTING
  let coPilotEnabled = true; 
  
  const CO_PILOT_DEBOUNCE = 2000; // 2s wait before analyzing
  const detectionMap = new Map<Element, { timer: number, text: string, status: 'clean' | 'toxic' | 'analyzing' }>();
  
  let activeBadge: HTMLElement | null = null;
  let activeInput: HTMLElement | null = null;
  
  console.log('[Co-Pilot] 🚀 Initializing Hate Speech Assistant...');
  showToast('🛡️ Co-Pilot Active'); // Visual confirmation for user

  // Sync with settings (optional, since we force enabled for now)
  chrome.storage.local.get(['text_changer_enabled'], (result) => {
    // @ts-ignore
    if (result && result.text_changer_enabled !== undefined) {
        // @ts-ignore
        coPilotEnabled = result.text_changer_enabled === true; 
        console.log('[Co-Pilot] Setting loaded:', coPilotEnabled);
    }
  });

  // Listen for input
  document.addEventListener('input', (e) => {
    if (!coPilotEnabled) return;
    const target = e.target as HTMLElement;
    if (!isValidInput(target)) return;
    
    handleInputActivity(target);
  }, true);

  // Listen for focus to show badge again if needed
  document.addEventListener('focus', (e) => {
    if (!coPilotEnabled) return;
    const target = e.target as HTMLElement;
    if (!isValidInput(target)) return;
    
    // Reposition/Show badge
    updateBadgeState(target);
  }, true);
  
  // Listen for scroll to update position
  window.addEventListener('scroll', () => {
    if (activeInput && activeBadge) repositionBadge(activeInput, activeBadge);
  }, true);

  function isValidInput(target: HTMLElement) {
    const tagName = target.tagName?.toUpperCase();
    const isInput = tagName === 'INPUT' && ['text', 'search', 'email', 'url', ''].includes((target as HTMLInputElement).type?.toLowerCase() || 'text');
    const isTextarea = tagName === 'TEXTAREA';
    const isContentEditable = target.isContentEditable || target.getAttribute('contenteditable') === 'true';
    return isInput || isTextarea || isContentEditable;
  }

  function handleInputActivity(target: HTMLElement) {
    activeInput = target;
    const text = getInputValue(target);
    
    // Clear existing timer
    const record = detectionMap.get(target);
    if (record?.timer) clearTimeout(record.timer);
    
    if (text.length < 3) {
        hideBadge();
        return;
    }

    // Show "Analyzing..." state (Gray dot or similar)
    showBadge(target, 'analyzing');

    // Set debounce timer
    const timer = window.setTimeout(() => {
        analyzeText(target, text);
    }, CO_PILOT_DEBOUNCE);
    
    detectionMap.set(target, { timer, text, status: 'analyzing' });
  }

  async function analyzeText(target: HTMLElement, text: string) {
    console.log('[Co-Pilot] 🔍 Analyzing:', text.substring(0, 30));
    
    if (text.trim().length < 5) return;

    try {
        const response = await new Promise<{success: boolean, text?: string, error?: string}>((resolve) => {
            chrome.runtime.sendMessage({ type: 'REPHRASE_TEXT', text }, (res) => {
                const err = chrome.runtime.lastError;
                resolve(err ? { success: false, error: err.message } : res);
            });
        });

        if (response.success && response.text) {
            const isToxic = response.text.trim() !== text.trim();
            if (isToxic) {
                console.log('[Co-Pilot] ⚠️ Toxic content detected!');
                // Store the fixed text to use it later
                target.dataset.fixedText = response.text;
                showBadge(target, 'toxic');
            } else {
                console.log('[Co-Pilot] ✅ Content is clean');
                showBadge(target, 'clean');
            }
        } else {
            console.error('[Co-Pilot] API Error:', response.error);
        }
    } catch (err) {
        console.error('[Co-Pilot] Error:', err);
    }
  }

  // --- UI LOGIC ---

  function showBadge(target: HTMLElement, state: 'analyzing' | 'toxic' | 'clean') {
    if (!activeBadge) createBadge();
    const badge = activeBadge!;
    
    // Reset classes
    badge.className = 'coc-badge';
    badge.title = '';
    badge.onclick = null;
    
    if (state === 'analyzing') {
        badge.innerHTML = '<div class="coc-spinner"></div>';
        badge.style.display = 'flex';
        badge.style.background = '#f3f4f6';
        badge.style.border = '2px solid #d1d5db';
    } else if (state === 'clean') {
        badge.innerHTML = '✨';
        badge.style.display = 'flex';
        badge.style.background = '#d1fae5';
        badge.style.border = '2px solid #34d399';
        // Hide after 2s
        setTimeout(() => { if(activeInput === target && detectionMap.get(target)?.status !== 'toxic') badge.style.display = 'none'; }, 2000);
    } else if (state === 'toxic') {
        badge.innerHTML = '🛡️ Fix';
        badge.style.display = 'flex';
        badge.style.background = '#fee2e2';
        badge.style.border = '2px solid #ef4444';
        badge.style.color = '#ef4444';
        badge.style.fontWeight = 'bold';
        badge.style.fontSize = '12px';
        badge.style.cursor = 'pointer';
        badge.title = 'Hate speech detected. Click to fix.';
        
        badge.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            applyFix(target);
        };
    }
    
    repositionBadge(target, badge);
  }

  function createBadge() {
    const b = document.createElement('div');
    b.id = 'coc-copilot-badge';
    Object.assign(b.style, {
        position: 'absolute',
        zIndex: '999999',
        padding: '4px 8px',
        borderRadius: '20px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 0.2s',
        fontFamily: 'sans-serif',
        height: '28px'
    });
    
    // Add spinner style
    const style = document.createElement('style');
    style.textContent = `
        .coc-spinner {
            border: 2px solid #f3f3f3;
            border-top: 2px solid #3498db;
            border-radius: 50%;
            width: 12px;
            height: 12px;
            animation: coc-spin 1s linear infinite;
        }
        @keyframes coc-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .coc-badge:hover { transform: scale(1.05); }
    `;
    document.head.appendChild(style);
    document.body.appendChild(b);
    activeBadge = b;
  }

  function hideBadge() {
    if (activeBadge) activeBadge.style.display = 'none';
  }

  function repositionBadge(input: HTMLElement, badge: HTMLElement) {
    const rect = input.getBoundingClientRect();
    const scrollX = window.scrollX || window.pageXOffset;
    const scrollY = window.scrollY || window.pageYOffset;
    
    // Position bottom-right of input
    badge.style.left = (rect.right + scrollX - 80) + 'px'; // Inset from right
    badge.style.top = (rect.bottom + scrollY - 35) + 'px'; // Inset from bottom
  }
  
  function updateBadgeState(_target: HTMLElement) {
    // Check detection map
    // (Logic omitted for brevity, usually we'd restore state)
  }

  function applyFix(target: HTMLElement) {
    const fixedText = target.dataset.fixedText;
    if (!fixedText) return;
    
    // Animate
    if(activeBadge) activeBadge.innerHTML = '✨ Fixed!';
    
    // Update value
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        (target as HTMLInputElement).value = fixedText;
    } else {
        target.innerText = fixedText;
    }
    target.dispatchEvent(new Event('input', { bubbles: true }));
    
    // Hide badge
    setTimeout(hideBadge, 1500);
  }

  function getInputValue(el: HTMLElement): string {
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return (el as HTMLInputElement).value || '';
    return el.innerText || el.textContent || '';
  }

  function showToast(msg: string) {
    const t = document.createElement('div');
    t.innerText = msg;
    Object.assign(t.style, {
        position: 'fixed', top: '20px', right: '20px',
        background: '#10b981', color: 'white', padding: '10px 20px',
        borderRadius: '8px', zIndex: '9999999',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        fontFamily: 'sans-serif', fontWeight: 'bold'
    });
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }


  // =========================================
  // SESSION SYNC & SCREENSHOT AUDIT LOGIC
  // =========================================
  
  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.type === 'GET_SUPABASE_SESSION') {
      try {
        const key = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
        if (key) {
          const sessionStr = localStorage.getItem(key);
          if (sessionStr) {
             // @ts-ignore
            sendResponse({ session: JSON.parse(sessionStr) });
            return true;
          }
        }
        sendResponse({ session: null });
      } catch (e: any) {
        sendResponse({ error: e.message });
      }
    }
    
    if (request.type === 'TRIGGER_SCREENSHOT_AUDIT') {
      startScreenshotSelection();
    }
    
    return true;
  });

  // Custom Screenshot Shortcut
  document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+S or Ctrl+Shift+A
    if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
       if (e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'a') {
          e.preventDefault();
          e.stopPropagation();
          console.log('[Click or Cap] Starting selection...');
          startScreenshotSelection();
       }
    }
  });

  let selectionOverlay: HTMLDivElement | null = null;
  let isSelecting = false;
  let startX = 0, startY = 0;

  async function startScreenshotSelection() {
    // Check audit enabled
    try {
      const { enabled } = await new Promise<{enabled: boolean}>((resolve) => {
        chrome.runtime.sendMessage({ type: 'CHECK_AUDIT_ENABLED' }, resolve);
      });
      
      if (!enabled) {
        showNotification("Please enable 'Audit' in the extension popup first.");
        return;
      }
    } catch (err) {
      console.log("Context check failed, assuming enabled for dev", err);
    }
    
    if (selectionOverlay) {
      removeSelectionOverlay();
      return;
    }
    
    // Create overlay
    selectionOverlay = document.createElement('div');
    selectionOverlay.id = 'coc-selection-overlay';
    Object.assign(selectionOverlay.style, {
      position: 'fixed', inset: '0', zIndex: '2147483646',
      cursor: 'crosshair', background: 'rgba(0, 0, 0, 0.2)'
    });
    
    const hint = document.createElement('div');
    Object.assign(hint.style, {
      position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
      background: '#000', color: '#fff', padding: '12px 24px',
      fontFamily: '"Space Grotesk", sans-serif', fontWeight: '900', fontSize: '14px',
      textTransform: 'uppercase', border: '3px solid #000', boxShadow: '4px 4px 0px 0px #e12320',
      zIndex: '2147483647', pointerEvents: 'none'
    });
    hint.innerHTML = '🧢 Drag to Select • <span style="color:#e12320">ESC</span> Cancel';
    
    const box = document.createElement('div');
    Object.assign(box.style, {
      position: 'absolute', border: '3px solid #e12320', background: 'rgba(225, 35, 32, 0.1)',
      boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)', display: 'none', pointerEvents: 'none'
    });
    
    selectionOverlay.appendChild(hint);
    selectionOverlay.appendChild(box);
    document.body.appendChild(selectionOverlay);
    
    // Event Handlers
    const handleMouseDown = (e: MouseEvent) => {
      isSelecting = true;
      startX = e.clientX;
      startY = e.clientY;
      box.style.display = 'block';
      updateBox(e.clientX, e.clientY);
    };
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!isSelecting) return;
      updateBox(e.clientX, e.clientY);
    };
    
    const handleMouseUp = async (e: MouseEvent) => {
      if (!isSelecting) return;
      isSelecting = false;
      
      const width = Math.abs(e.clientX - startX);
      const height = Math.abs(e.clientY - startY);
      const left = Math.min(startX, e.clientX);
      const top = Math.min(startY, e.clientY);
      
      removeSelectionOverlay();
      
      if (width < 10 || height < 10) return;
      
      await captureAndCrop({ left, top, width, height });
    };
    
    function updateBox(cx: number, cy: number) {
      const w = Math.abs(cx - startX);
      const h = Math.abs(cy - startY);
      const l = Math.min(startX, cx);
      const t = Math.min(startY, cy);
      box.style.left = l + 'px'; box.style.top = t + 'px';
      box.style.width = w + 'px'; box.style.height = h + 'px';
    }
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') removeSelectionOverlay();
    };
    
    selectionOverlay.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    
    // @ts-ignore
    selectionOverlay._cleanup = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }

  function removeSelectionOverlay() {
    if (selectionOverlay) {
        // @ts-ignore
      if (selectionOverlay._cleanup) selectionOverlay._cleanup();
      selectionOverlay.remove();
      selectionOverlay = null;
    }
    isSelecting = false;
  }

  async function captureAndCrop(bounds: {left: number, top: number, width: number, height: number}) {
    try {
      const { dataUrl, error } = await new Promise<{dataUrl?: string, error?: string}>(resolve => {
        chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' }, resolve);
      });
      
      if (error) throw new Error(error);
      if (!dataUrl) throw new Error("No data URL received");
      
      const img = new Image();
      img.onload = () => {
        const dpr = window.devicePixelRatio || 1;
        const canvas = document.createElement('canvas');
        canvas.width = bounds.width * dpr;
        canvas.height = bounds.height * dpr;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img,
                bounds.left * dpr, bounds.top * dpr, bounds.width * dpr, bounds.height * dpr,
                0, 0, bounds.width * dpr, bounds.height * dpr
            );
            window.__cocScreenshotData = canvas.toDataURL('image/png');
            startFullAudit();
        }
      };
      img.src = dataUrl;
      
    } catch (err: any) {
      console.error('Capture failed:', err);
      showNotification('Capture failed: ' + err.message);
    }
  }

  async function startFullAudit() {
    const imageData = window.__cocScreenshotData;
    if (!imageData) return;
    injectAuditUI(imageData);
    window.__cocScreenshotData = null;
  }

  function injectAuditUI(imageData: string) {
    const container = document.createElement('div');
    container.id = 'click-or-cap-audit-root';
    document.body.appendChild(container);
    renderAuditUI(container, imageData);
  }

  function renderLoading(container: HTMLElement) {
    console.log('Rendering Loading UI...');
    container.innerHTML = `
        <div style="position:fixed; inset:0; background:rgba(0,0,0,0.9); display:flex; align-items:center; justify-content:center; flex-direction:column; color:white; z-index:2147483647;">
        <div style="width:50px; height:50px; border:4px solid white; border-top-color:#e12320; border-radius:50%; animation:spin 1s linear infinite;"></div>
        <p style="margin-top:20px; font-weight:900; letter-spacing:0.2em; text-transform:uppercase;">Scanning...</p>
        <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
        </div>
    `;
  }

  function renderAuditUI(container: HTMLElement, imageData: string) {
    console.log('Injecting Audit UI Container');
    container.className = 'coc-audit-container';
    Object.assign(container.style, {
        position: 'fixed', inset: '0', zIndex: '2147483647',
        fontFamily: '"Space Grotesk", sans-serif',
        display: 'block'
    });
    
    renderLoading(container);
    
    // Real API Call
    chrome.runtime.sendMessage({ type: 'ANALYZE_IMAGE', image: imageData }, (response) => {
        if (chrome.runtime.lastError || !response || !response.success) {
            console.error('Audit Failed:', response?.error || chrome.runtime.lastError?.message);
            showNotification('Audit failed: ' + (response?.error || 'Unknown error'));
            container.remove();
            return;
        }

        console.log('Audit Complete - Rendering Results:', response.data);
        renderResults(container, response.data);
    });
  }

  function renderResults(container: HTMLElement, data: any) {
    container.innerHTML = `
        <div style="position:fixed; inset:0; background:rgba(0,0,0,0.8); display:flex; align-items:center; justify-content:center;">
        <div style="background:#FAF9F6; border:3px solid black; width:100%; max-width:500px; box-shadow:10px 10px 0 black; padding:0;">
            <div style="background:black; color:white; padding:15px; display:flex; justify-content:space-between; align-items:center;">
            <h2 style="margin:0; font-weight:900; text-transform:uppercase;">AI Analysis Complete</h2>
            <button id="coc-close-res" style="background:white; border:none; padding:5px 10px; font-weight:bold; cursor:pointer;">✕</button>
            </div>
            <div style="padding:20px; display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; text-align:center;">
            ${Object.entries(data.axes).map(([key, val]: [string, any]) => `
                <div style="border:2px solid black; padding:10px;">
                <div style="font-size:24px; font-weight:900;">${val.score}%</div>
                <div style="font-size:10px; text-transform:uppercase; font-weight:bold;">${key}</div>
                </div>
            `).join('')}
            </div>
            <div style="padding:20px; border-top:2px solid black;">
            <p style="margin:0; font-weight:bold;">Impact: ${data.overall_trust_impact} pts</p>
            </div>
        </div>
        </div>
    `;
    const btn = document.getElementById('coc-close-res');
    if(btn) btn.onclick = () => container.remove();
  }

  function showNotification(msg: string) {
    const n = document.createElement('div');
    n.textContent = '⚠️ ' + msg;
    Object.assign(n.style, {
        position:'fixed', bottom:'20px', left:'20px',
        background:'#e12320', color:'white', padding:'10px 20px',
        border:'2px solid black', zIndex:'2147483647', fontWeight:'bold'
    });
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 4000);
  }
}
