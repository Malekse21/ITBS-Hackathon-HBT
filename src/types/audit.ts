// Types for Screenshot Audit Feature

export interface AuditAxis {
  score: number;
  severity: 'LOW' | 'MODERATE' | 'HIGH';
  markers: string[];
  interpretation: string;
  action_options?: string[];
  fact_check_url?: string;
}

export interface AuditResponse {
  analysis_id: string;
  axes: {
    toxicity: AuditAxis;
    veracity: AuditAxis;
    authenticity: AuditAxis;
  };
  overall_trust_impact: number;
  ysci_category: string;
}

export interface AuditRequest {
  image_base64: string;
  user_id: string;
  source_url: string;
  timestamp: string;
}

export type AxisType = 'toxicity' | 'veracity' | 'authenticity';
