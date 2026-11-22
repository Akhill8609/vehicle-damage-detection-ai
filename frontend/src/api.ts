import axios from 'axios';
import {
  AssessmentResponse,
  BackendHealth,
  ComparativeCostEstimate,
  CostEstimateItem,
  InferenceResponse,
  NonVehicleErrorDetail,
  SeverityClass,
  VehicleCategory,
} from './types';

export const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

export const isNonVehicleError = (
  err: any
): err is { response: { status: 422; data: { detail: NonVehicleErrorDetail } } } => {
  return (
    err?.response?.status === 422 &&
    err?.response?.data?.detail?.error_code === 'NON_VEHICLE_IMAGE'
  );
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

export const fetchBackendHealth = async (): Promise<BackendHealth> => {
  const response = await apiClient.get<BackendHealth>('/health');
  return response.data;
};

export const predictDamageImage = async (file: File): Promise<InferenceResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<InferenceResponse>('/predict', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const uploadAssessmentImage = async (
  file: File,
  vehicleCategory: string = 'auto',
  vehicleId?: string,
  vehicleMakeModel?: string
): Promise<AssessmentResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  if (vehicleCategory && vehicleCategory !== 'auto') {
    formData.append('vehicle_category', vehicleCategory);
  }
  if (vehicleId) formData.append('vehicle_id', vehicleId);
  if (vehicleMakeModel) formData.append('vehicle_make_model', vehicleMakeModel);

  const response = await apiClient.post<AssessmentResponse>('/assessments/upload-image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const fetchAssessments = async (params?: {
  severity?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<AssessmentResponse[]> => {
  const response = await apiClient.get<AssessmentResponse[]>('/assessments', {
    params,
  });
  return response.data;
};

export const fetchAssessmentById = async (assessmentId: string): Promise<AssessmentResponse> => {
  const response = await apiClient.get<AssessmentResponse>(`/assessments/${assessmentId}`);
  return response.data;
};

export const calculateCostEstimateApi = async (
  severity: SeverityClass,
  vehicleCategory: VehicleCategory
): Promise<ComparativeCostEstimate> => {
  try {
    const response = await apiClient.post<ComparativeCostEstimate>('/assessments/calculate-cost', {
      severity,
      vehicle_category: vehicleCategory,
    });
    return response.data;
  } catch (err) {
    // Graceful fallback to client-side math if server is unreachable
    return calculateCostEstimate(severity, vehicleCategory);
  }
};

export const downloadReportPdf = async (assessmentId: string, customFilename?: string): Promise<void> => {
  const response = await apiClient.get(`/assessments/${assessmentId}/report.pdf`, {
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = customFilename || `Inspection_Report_${assessmentId.slice(0, 8)}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
};

// Documented Cost Matrix Baselines (from ml/cost_matrix.json)
export const VEHICLE_MULTIPLIERS: Record<VehicleCategory, { label: string; multiplier: number }> = {
  hatchback: { label: 'Hatchback (e.g. Swift, i20, Polo)', multiplier: 1.0 },
  sedan: { label: 'Sedan (e.g. City, Verna, Ciaz)', multiplier: 1.25 },
  suv: { label: 'Compact / Full SUV (e.g. Creta, Fortuner)', multiplier: 1.55 },
  luxury: { label: 'Premium / Luxury (e.g. BMW, Mercedes)', multiplier: 2.80 },
};

export const SEVERITY_BASELINES: Record<
  SeverityClass,
  {
    authorized: { fee: number; parts: number; labor: number; days: number; scope: string };
    local: { fee: number; parts: number; labor: number; days: number; scope: string };
  }
> = {
  undamaged: {
    authorized: {
      fee: 1500,
      parts: 0,
      labor: 0,
      days: 1,
      scope: 'Standard multi-point safety & body inspection. No repairs required.',
    },
    local: {
      fee: 500,
      parts: 0,
      labor: 0,
      days: 1,
      scope: 'Visual inspection. Panel and paintwork intact.',
    },
  },
  minor: {
    authorized: {
      fee: 2000,
      parts: 3500,
      labor: 4500,
      days: 2,
      scope: 'OEM clear-coat rubbing, buffing, localized bumper refinishing with factory paint code.',
    },
    local: {
      fee: 500,
      parts: 1200,
      labor: 2200,
      days: 1,
      scope: 'Spot polish, paintless dent removal (PDR) or localized touch-up blending.',
    },
  },
  moderate: {
    authorized: {
      fee: 3000,
      parts: 16500,
      labor: 11500,
      days: 5,
      scope: 'OEM bumper replacement or heavy panel beating, multi-stage baking booth repaint, bracket alignment.',
    },
    local: {
      fee: 800,
      parts: 8500,
      labor: 6500,
      days: 3,
      scope: 'Panel repair beating, plastic welding, high-grade 2K paint refinishing.',
    },
  },
  severe: {
    authorized: {
      fee: 5000,
      parts: 55000,
      labor: 28000,
      days: 14,
      scope: 'Complete structural chassis alignment, multiple OEM body panels replacement, full booth respray, suspension/radiator check.',
    },
    local: {
      fee: 1500,
      parts: 32000,
      labor: 16000,
      days: 8,
      scope: 'Chassis pulling jig, OES panel replacement, welding, comprehensive repainting.',
    },
  },
};

export const calculateCostEstimate = (
  severity: SeverityClass,
  category: VehicleCategory
): ComparativeCostEstimate => {
  const mult = VEHICLE_MULTIPLIERS[category].multiplier;
  const base = SEVERITY_BASELINES[severity];

  const authParts = Math.round(base.authorized.parts * mult);
  const authLabor = Math.round(base.authorized.labor * mult);
  const authFee = Math.round(base.authorized.fee * mult);
  const authTotal = authParts + authLabor + authFee;

  const localParts = Math.round(base.local.parts * mult);
  const localLabor = Math.round(base.local.labor * mult);
  const localFee = Math.round(base.local.fee * mult);
  const localTotal = localParts + localLabor + localFee;

  const savingsAmount = authTotal - localTotal;
  const savingsPercentage = authTotal > 0 ? (savingsAmount / authTotal) * 100 : 0;

  const authItem: CostEstimateItem = {
    inspection_fee: authFee,
    parts_cost: authParts,
    labor_cost: authLabor,
    total_cost: authTotal,
    turnaround_days: base.authorized.days,
    repair_scope: base.authorized.scope,
  };

  const localItem: CostEstimateItem = {
    inspection_fee: localFee,
    parts_cost: localParts,
    labor_cost: localLabor,
    total_cost: localTotal,
    turnaround_days: base.local.days,
    repair_scope: base.local.scope,
  };

  const isRepairRequired = severity !== 'undamaged';

  return {
    currency: 'INR',
    vehicle_category: category,
    category_multiplier: mult,
    severity,
    is_repair_required: isRepairRequired,
    estimate_type: isRepairRequired ? 'repair_estimate' : 'inspection_only',
    comparison_label: isRepairRequired ? 'Potential Repair Savings' : 'Inspection Fee Difference',
    summary_notes: isRepairRequired
      ? 'Indicative algorithmic repair estimate calibrated to vehicle segment multiplier.'
      : 'No vehicle repair indicated by model. Figures reflect standard multi-point safety & body inspection assessment fees only. Parts and labor repair costs are zero (Rs. 0).',
    authorized: authItem,
    local: localItem,
    savings_amount: savingsAmount,
    savings_percentage: Math.round(savingsPercentage * 10) / 10,
    pricing_basis: 'Client-side fallback baseline matrix',
    estimate_disclaimer:
      'Estimates are indicative algorithmic calculations for comparative analysis.',
    is_authoritative_calculation: false,
  };
};
