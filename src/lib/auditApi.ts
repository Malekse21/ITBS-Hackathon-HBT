// API integration for Screenshot Audit using FastAPI backend
import type { AuditResponse, AuditAxis } from '../types/audit';

// FastAPI backend endpoint - update this to your deployed URL
const API_BASE_URL = 'http://localhost:8000';

// Set to true to use mock data (for development without backend)
const USE_MOCK = false;

// Backend response type from /analyze-image endpoint
interface AnalyzeImageResponse {
  action: string;      // 'allow' | 'warn' | 'block'
  score: number;       // 0-100 hate speech score
  reason: string;      // Brief explanation
  analysis: string;    // Full AI analysis
}

// Convert score to severity level
function scoreToSeverity(score: number): 'LOW' | 'MODERATE' | 'HIGH' {
  if (score >= 70) return 'HIGH';
  if (score >= 40) return 'MODERATE';
  return 'LOW';
}

// Parse markers from analysis text
function extractMarkers(analysis: string): string[] {
  const markers: string[] = [];
  const lowerAnalysis = analysis.toLowerCase();
  
  if (lowerAnalysis.includes('hate speech')) markers.push('hate speech');
  if (lowerAnalysis.includes('harassment')) markers.push('harassment');
  if (lowerAnalysis.includes('discriminat')) markers.push('discrimination');
  if (lowerAnalysis.includes('threat')) markers.push('threatening content');
  if (lowerAnalysis.includes('violence')) markers.push('violent content');
  if (lowerAnalysis.includes('offensive')) markers.push('offensive language');
  if (lowerAnalysis.includes('derogatory')) markers.push('derogatory terms');
  if (lowerAnalysis.includes('slur')) markers.push('slurs');
  
  return markers.length > 0 ? markers : ['content analyzed'];
}

// Get action options based on score
function getActionOptions(score: number): string[] {
  if (score >= 70) return ['Report', 'Block User', 'De-escalate'];
  if (score >= 40) return ['De-escalate', 'Report', 'Ignore'];
  return ['Continue', 'Report'];
}

// Calculate trust impact from score
function calculateTrustImpact(score: number): number {
  // Higher hate speech score = more negative trust impact
  if (score >= 70) return -Math.floor(score / 5);
  if (score >= 40) return -Math.floor(score / 10);
  return 0;
}

// Get YSCI category based on analysis
function getYsciCategory(score: number, action: string): string {
  if (action === 'block' || score >= 70) return 'Fighting Hate Speech';
  if (action === 'warn' || score >= 40) return 'Content Awareness';
  return 'Safe Content';
}

// Mock response for development/testing
const MOCK_RESPONSE: AuditResponse = {
  analysis_id: 'mock-' + Date.now(),
  axes: {
    toxicity: {
      score: 78,
      severity: 'HIGH',
      markers: ['identity-based harassment', 'dehumanizing language'],
      interpretation: 'High levels of identity-based harassment detected.',
      action_options: ['De-escalate', 'Support Victim', 'Report']
    },
    veracity: {
      score: 34,
      severity: 'LOW',
      markers: ['Fear-mongering', 'Missing context'],
      interpretation: 'Content uses fear-mongering tactics.',
      fact_check_url: 'https://factcheck.org/example'
    },
    authenticity: {
      score: 62,
      severity: 'MODERATE',
      markers: ['Synthetic patterns'],
      interpretation: 'Moderate AI-generation concerns detected.'
    }
  },
  overall_trust_impact: -15,
  ysci_category: 'Fighting Disinformation'
};

export async function submitScreenshotAudit(
  imageBase64: string,
  _userId: string,
  sourceUrl: string
): Promise<AuditResponse> {
  // Use mock data for development without backend
  if (USE_MOCK) {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return { ...MOCK_RESPONSE, analysis_id: 'mock-' + Date.now() };
  }

  try {
    // Call the FastAPI /analyze-image endpoint
    const response = await fetch(`${API_BASE_URL}/analyze-image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_data: imageBase64,
        description: `Screenshot audit from ${sourceUrl}`
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API error ${response.status}: ${errorText}`);
    }

    const data: AnalyzeImageResponse = await response.json();
    
    // Map backend response to AuditResponse structure
    const toxicityAxis: AuditAxis = {
      score: data.score,
      severity: scoreToSeverity(data.score),
      markers: extractMarkers(data.analysis),
      interpretation: data.reason || data.analysis,
      action_options: getActionOptions(data.score)
    };

    // For veracity and authenticity, we use placeholder values
    // since the backend only analyzes hate speech currently
    const veracityAxis: AuditAxis = {
      score: 50,
      severity: 'MODERATE',
      markers: ['Pending analysis'],
      interpretation: 'Veracity analysis not yet implemented for images.'
    };

    const authenticityAxis: AuditAxis = {
      score: 50,
      severity: 'MODERATE',
      markers: ['Pending analysis'],
      interpretation: 'Authenticity analysis not yet implemented for images.'
    };

    return {
      analysis_id: `audit-${Date.now()}`,
      axes: {
        toxicity: toxicityAxis,
        veracity: veracityAxis,
        authenticity: authenticityAxis
      },
      overall_trust_impact: calculateTrustImpact(data.score),
      ysci_category: getYsciCategory(data.score, data.action)
    };

  } catch (error) {
    console.error('[AuditAPI] Error:', error);
    throw error;
  }
}

// Export helper to analyze image URL directly
export async function analyzeImageUrl(
  imageUrl: string,
  description?: string
): Promise<AnalyzeImageResponse> {
  const response = await fetch(`${API_BASE_URL}/analyze-image`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image_url: imageUrl,
      description: description || 'Image analysis request'
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error ${response.status}: ${errorText}`);
  }

  return response.json();
}
