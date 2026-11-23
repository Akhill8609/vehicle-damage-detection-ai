export type SeverityClass = 'undamaged' | 'minor' | 'moderate' | 'severe';

export type VehicleCategory = 'hatchback' | 'sedan' | 'suv' | 'luxury';

export interface ModelStatus {
  is_ready: boolean;
  status: string;
  weights_path: string;
  weights_present: boolean;
  target_architecture: string;
  supported_classes: string[];
  has_internal_rescaling?: boolean;
  detail: string;
}

export interface VehicleGateStatus {
  is_ready: boolean;
  status: string;
  architecture: string;
  min_probability_threshold: number;
  top_match_threshold?: number;
  top_n_match?: number;
  allowlisted_classes_count?: number;
  gate_enabled?: boolean;
}

export interface BackendHealth {
  status: 'healthy' | 'unavailable' | 'degraded';
  service: string;
  environment: string;
  api_version: string;
  model: ModelStatus;
  damage_model?: ModelStatus;
  vehicle_gate?: VehicleGateStatus;
  vehicle_identifier?: {
    is_ready: boolean;
    status: string;
    provider: string;
    gemini_api_configured: boolean;
    primary_model: string;
    fallback_models: string[];
    local_gate_ready: boolean;
    local_architecture: string;
  };
  cost_model?: {
    is_ready: boolean;
    status: string;
    catalog_count: number;
    pricing_engine: string;
    r2_score: number;
    mae_inr: number;
    algorithm: string;
  };
  storage: {
    uploads_dir_exists: boolean;
    frames_dir_exists: boolean;
    reports_dir_exists: boolean;
  };
}

export interface VehicleVerificationResult {
  is_vehicle: boolean;
  vehicle_probability: number;
  matched_label?: string;
  gate_time_ms: number;
  top_predictions?: Array<{ label: string; probability: number }>;
  matched_vehicle_labels?: Array<{ label: string; probability: number; rank: number }>;
  brand?: string;
  model?: string;
  body_segment?: VehicleCategory;
  brand_tier?: string;
  estimated_ex_showroom_lakhs?: number;
  registration_plate?: string | null;
  identification_source?: string;
  is_damaged?: boolean;
  visual_severity?: SeverityClass;
  visual_severity_confidence?: number;
  damaged_panels?: string[];
  damage_observations?: string;
  decision_source?: string;
}

export interface NonVehicleErrorDetail {
  error_code: 'NON_VEHICLE_IMAGE';
  message: string;
  detected_subject: string;
  detected_confidence: number;
  vehicle_probability: number;
  top_predictions: Array<{ label: string; probability: number }>;
  gate_time_ms: number;
  matched_vehicle_labels?: Array<{ label: string; probability: number; rank: number }>;
}

export interface InferenceResponse {
  success: boolean;
  filename: string;
  predicted_class: SeverityClass;
  overall_severity?: SeverityClass;
  confidence: number;
  decision_source?: string;
  fusion_rationale?: string;
  class_probabilities: Record<SeverityClass, number>;
  inference_time_ms: number;
  target_architecture: string;
  is_trained_inference: boolean;
  vehicle_verification?: VehicleVerificationResult;
  visual_inspection?: {
    is_damaged: boolean;
    visual_severity: SeverityClass;
    visual_severity_confidence: number;
    damaged_panels: string[];
    damage_observations: string;
  };
  cnn_raw_prediction?: {
    predicted_class: SeverityClass;
    raw_top_class?: string;
    confidence: number;
    damage_probability?: number;
    decision_rule?: string;
    crop_count?: number;
  };
}

export interface VideoKeyframe {
  keyframe_number: number;
  frame_index: number;
  timestamp_sec: number;
  filename: string;
  rel_path: string;
  url: string;
  sharpness_score: number;
  predicted_class: SeverityClass;
  confidence: number;
  damage_probability: number;
  class_probabilities?: Record<SeverityClass, number>;
  inference_time_ms?: number;
  crop_count?: number;
  decision_rule?: string;
}

export interface AssessmentResponse extends InferenceResponse {
  assessment_id: string;
  media_type: string;
  timestamp: string;
  vehicle_category: VehicleCategory;
  overall_severity: SeverityClass;
  vehicle_id?: string;
  vehicle_identifier?: string;
  vehicle_make_model?: string;
  image_path?: string;
  gradcam_path?: string;
  gradcam_url?: string;
  video_duration_sec?: number;
  frames_analyzed?: number;
  peak_keyframe_number?: number;
  peak_keyframe_time_sec?: number;
  total_processing_time_ms?: number;
  keyframes?: VideoKeyframe[];
  report_path?: string;
  estimates?: ComparativeCostEstimate;
  detected_brand?: string;
  detected_model?: string;
  detected_segment?: VehicleCategory;
  vehicle_confidence?: number;
  detected_registration?: string;
  identification_source?: string;
  matched_catalog_vehicle?: string;
  pricing_engine?: string;
  damage_probability?: number;
  decision_rule?: string;
  damaged_panels?: string[];
  damage_observations?: string;
  visual_severity?: SeverityClass;
  decision_source?: string;
  fusion_rationale?: string;
  damaged_panel_count?: number;
  insurance_guidance?: InsuranceGuidance;
}

export interface InsuranceGuidance {
  recommendation: 'no_claim_needed' | 'pay_out_of_pocket' | 'claim_recommended' | 'claim_strongly_recommended';
  headline: string;
  summary: string;
  compulsory_deductible_inr: number;
}

export interface BenchmarkMetrics {
  accuracy: number;
  macroF1: number;
  testSamples: number;
  targetArchitecture: string;
  inputShape: string;
  citation: string;
}

export interface CostEstimateItem {
  inspection_fee: number;
  parts_cost: number;
  labor_cost: number;
  total_cost: number;
  turnaround_days: number;
  repair_scope: string;
}

export interface ComparativeCostEstimate {
  currency: string;
  vehicle_category: VehicleCategory;
  category_multiplier: number;
  severity: SeverityClass;
  is_repair_required?: boolean;
  estimate_type?: 'inspection_only' | 'repair_estimate';
  comparison_label?: string;
  summary_notes?: string;
  authorized: CostEstimateItem;
  local: CostEstimateItem;
  savings_amount: number;
  savings_percentage: number;
  pricing_basis?: string;
  pricing_engine?: string;
  matched_catalog_vehicle?: string;
  ex_showroom_lakhs?: number;
  brand_tier?: string;
  model_metrics?: {
    r2_score: number;
    mae_inr: number;
  };
  insurance_guidance?: InsuranceGuidance;
  estimate_disclaimer?: string;
  is_authoritative_calculation?: boolean;
}

export interface InspectionRecord {
  id: string;
  timestamp: string;
  vehicle_identifier: string;
  vehicle_make_model: string;
  vehicle_category: VehicleCategory;
  predicted_class: SeverityClass;
  confidence: number;
  class_probabilities: Record<SeverityClass, number>;
  inference_time_ms: number;
  estimated_cost_authorized?: number;
  estimated_cost_local?: number;
  estimated_savings?: number;
  image_preview?: string;
  status: 'completed' | 'pending' | 'failed';
  media_type?: string;
}

export type ActiveTab = 'dashboard' | 'new-inspection' | 'analysis-results' | 'cost-comparison' | 'history' | 'system-specs';
