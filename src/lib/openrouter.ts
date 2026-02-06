/**
 * OpenRouter API utility for AI text rephrasing
 * Uses free model: meta-llama/llama-3.2-3b-instruct:free
 */

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const FREE_MODEL = 'meta-llama/llama-3.2-3b-instruct:free';

export interface RephraseResult {
  success: boolean;
  text?: string;
  error?: string;
}

/**
 * Rephrase text to be cleaner and more professional
 */
export async function rephraseText(text: string, apiKey: string): Promise<RephraseResult> {
  if (!text || text.trim().length < 10) {
    return { success: false, error: 'Text too short to rephrase' };
  }

  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    return { success: false, error: 'OpenRouter API key not configured' };
  }

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'chrome-extension://click-or-cap',
        'X-Title': 'Click or Cap Extension'
      },
      body: JSON.stringify({
        model: FREE_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that rephrases text to be cleaner, more professional, and well-written. Keep the same meaning but improve clarity, grammar, and tone. Only respond with the rephrased text, nothing else. Do not add quotes or explanations.'
          },
          {
            role: 'user',
            content: `Rephrase this text: "${text}"`
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { 
        success: false, 
        error: errorData.error?.message || `API error: ${response.status}` 
      };
    }

    const data = await response.json();
    const rephrasedText = data.choices?.[0]?.message?.content?.trim();

    if (!rephrasedText) {
      return { success: false, error: 'No response from AI' };
    }

    // Clean up any quotes the model might have added
    const cleanText = rephrasedText.replace(/^["']|["']$/g, '');

    return { success: true, text: cleanText };
  } catch (error: any) {
    return { success: false, error: error.message || 'Network error' };
  }
}
