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

export interface BackendHealth {
  status: 'healthy' | 'unavailable' | 'degraded';
  service: string;
  environment: string;
  api_version: string;
  model: ModelStatus;
  storage: {
    uploads_dir_exists: boolean;
    frames_dir_exists: boolean;
    reports_dir_exists: boolean;
  };
}

export interface InferenceResponse {
  success: boolean;
  filename: string;
  predicted_class: SeverityClass;
  confidence: number;
  class_probabilities: Record<SeverityClass, number>;
  inference_time_ms: number;
  target_architecture: string;
  is_trained_inference: boolean;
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
  report_path?: string;
  estimates?: ComparativeCostEstimate;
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
}

export type ActiveTab = 'dashboard' | 'new-inspection' | 'analysis-results' | 'cost-comparison' | 'history' | 'system-specs';
