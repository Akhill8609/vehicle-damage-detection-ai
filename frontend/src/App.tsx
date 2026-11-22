import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useOutletContext, useParams, Navigate } from 'react-router-dom';
import {
  AssessmentResponse,
  BackendHealth,
  InspectionRecord,
  SeverityClass,
  VehicleCategory,
} from './types';
import { fetchAssessments, fetchAssessmentById } from './api';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { NewInspectionView } from './components/NewInspectionView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { CostComparisonView } from './components/CostComparisonView';
import { HistoryView } from './components/HistoryView';
import { ModelArchitectureView } from './components/ModelArchitectureView';
import { PlusCircle, FileSearch, Loader2, ArrowLeft } from 'lucide-react';

const LandingPage = lazy(() => import('./pages/LandingPage'));

// Baseline fallback demonstration inspections
const INITIAL_RECORDS: InspectionRecord[] = [
  {
    id: 'e4a19b22-8172-4d56-9190-2e9140cfa012',
    timestamp: '2026-10-17T18:45:00Z',
    vehicle_identifier: 'KA-01-MJ-8821',
    vehicle_make_model: 'Hyundai Creta SX (2023)',
    vehicle_category: 'suv',
    predicted_class: 'moderate',
    confidence: 0.6069,
    class_probabilities: {
      undamaged: 0.0619,
      minor: 0.2973,
      moderate: 0.6069,
      severe: 0.0338,
    },
    inference_time_ms: 51.45,
    estimated_cost_authorized: 37975,
    estimated_cost_local: 19375,
    estimated_savings: 18600,
    status: 'completed',
  },
  {
    id: 'b7c33f81-5421-419a-9e12-8812fbc90a34',
    timestamp: '2026-10-17T16:15:00Z',
    vehicle_identifier: 'MH-02-CD-4102',
    vehicle_make_model: 'Maruti Suzuki Swift ZXi',
    vehicle_category: 'hatchback',
    predicted_class: 'undamaged',
    confidence: 0.8509,
    class_probabilities: {
      undamaged: 0.8509,
      minor: 0.0630,
      moderate: 0.0371,
      severe: 0.0489,
    },
    inference_time_ms: 53.95,
    estimated_cost_authorized: 1500,
    estimated_cost_local: 500,
    estimated_savings: 1000,
    status: 'completed',
  },
  {
    id: 'f1092aa8-7102-4b21-8172-619283eab811',
    timestamp: '2026-10-17T14:30:00Z',
    vehicle_identifier: 'DL-04-EK-9192',
    vehicle_make_model: 'Honda City ZX (2022)',
    vehicle_category: 'sedan',
    predicted_class: 'minor',
    confidence: 0.4665,
    class_probabilities: {
      undamaged: 0.4665,
      minor: 0.2775,
      moderate: 0.2140,
      severe: 0.0419,
    },
    inference_time_ms: 50.92,
    estimated_cost_authorized: 10000,
    estimated_cost_local: 4250,
    estimated_savings: 5750,
    status: 'completed',
  },
];

const convertAssessmentToRecord = (item: AssessmentResponse): InspectionRecord => ({
  id: item.assessment_id || (item as any).id,
  timestamp: item.timestamp || (item as any).created_at || new Date().toISOString(),
  vehicle_identifier: item.detected_registration || item.vehicle_id || item.vehicle_identifier || 'VEH-UNKNOWN',
  vehicle_make_model: item.matched_catalog_vehicle || item.vehicle_make_model || 'Vehicle (Standard)',
  vehicle_category: (item.detected_segment || item.vehicle_category || 'sedan') as VehicleCategory,
  predicted_class: item.predicted_class || item.overall_severity,
  confidence: item.confidence,
  class_probabilities: item.class_probabilities,
  inference_time_ms: item.inference_time_ms,
  estimated_cost_authorized: item.estimates?.authorized?.total_cost,
  estimated_cost_local: item.estimates?.local?.total_cost,
  estimated_savings: item.estimates?.savings_amount,
  image_preview: item.image_path ? `http://127.0.0.1:8000/${item.image_path}` : undefined,
  status: 'completed',
});

// Context type for AppShell outlet
export interface AppShellContext {
  health: BackendHealth | null;
  healthLoading: boolean;
  healthError: string | null;
  loadHealth: () => void;
  isSpecsModalOpen: boolean;
  setIsSpecsModalOpen: (open: boolean) => void;
}

export function useAppShellContext() {
  return useOutletContext<AppShellContext>();
}

/* ─── Dashboard Page Wrapper ─── */
function DashboardPage() {
  const { health, healthLoading, setIsSpecsModalOpen } = useAppShellContext();
  const { records, handleSelectRecord, handleSeverityCardClick } = useAppState();
  const navigate = useNavigate();

  return (
    <DashboardView
      health={health}
      healthLoading={healthLoading}
      records={records}
      onNavigate={(tab) => {
        const routeMap: Record<string, string> = {
          'new-inspection': '/inspection/new',
          'cost-comparison': '/costs',
          'history': '/history',
          'system-specs': '/model',
          'dashboard': '/dashboard',
        };
        navigate(routeMap[tab] || '/dashboard');
      }}
      onOpenSpecs={() => setIsSpecsModalOpen(true)}
      onSelectRecord={(record) => {
        handleSelectRecord(record);
        navigate('/results/' + record.id);
      }}
      onSelectSeverityFilter={(severity) => {
        handleSeverityCardClick(severity);
        navigate('/costs');
      }}
    />
  );
}

/* ─── Inspect Page Wrapper ─── */
function InspectPage() {
  const navigate = useNavigate();
  const { handleAssessmentComplete } = useAppState();

  return (
    <NewInspectionView
      onAssessmentComplete={(result, vehicleInfo) => {
        handleAssessmentComplete(result, vehicleInfo);
        navigate('/results/' + (result.assessment_id || 'latest'));
      }}
      onCancel={() => navigate('/dashboard')}
    />
  );
}

/* ─── Results Page Wrapper ─── */
function ResultsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { currentAssessment, currentVehicleInfo, handleSelectRecord, records } = useAppState();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id || id === 'latest') return;
    if (
      currentAssessment &&
      (currentAssessment.assessment_id === id || (currentAssessment as any).id === id)
    ) {
      return;
    }
    const localMatch = records.find((r) => r.id === id);
    if (localMatch) {
      handleSelectRecord(localMatch);
      return;
    }
    let isMounted = true;
    setLoading(true);
    fetchAssessmentById(id)
      .then((data) => {
        if (isMounted && data) {
          handleSelectRecord(convertAssessmentToRecord(data));
        }
      })
      .catch((err) => {
        console.warn('Could not load assessment by ID:', id, err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [id, currentAssessment, records]);

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-[#121924] border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-card">
        <Loader2 className="w-8 h-8 text-cobalt-400 animate-spin mx-auto" />
        <p className="text-xs text-white/50 font-mono">Retrieving assessment record {id}...</p>
      </div>
    );
  }

  if (!currentAssessment) {
    return (
      <div className="max-w-md mx-auto bg-[#121924] border border-white/10 rounded-2xl p-8 text-center space-y-5 shadow-card">
        <div className="w-12 h-12 rounded-xl bg-white/5 text-cobalt-400 flex items-center justify-center mx-auto border border-white/10">
          <FileSearch className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">No Active Inspection Loaded</h3>
          <p className="text-xs text-white/50 max-w-sm mx-auto mt-1 leading-relaxed">
            Upload a vehicle photograph in New Inspection to evaluate damage severity with MobileNetV2.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/inspection/new')}
            className="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20 inline-flex items-center gap-2 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Initiate New Inspection</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <AnalysisResultsView
      assessment={currentAssessment}
      vehicleInfo={currentVehicleInfo}
      onViewCostComparison={() => navigate('/costs')}
      onNewInspection={() => navigate('/inspection/new')}
    />
  );
}

/* ─── Cost Page Wrapper ─── */
function CostPage() {
  const navigate = useNavigate();
  const { currentAssessment, currentVehicleInfo, selectedSeverityForCost } = useAppState();

  return (
    <CostComparisonView
      initialSeverity={currentAssessment?.predicted_class || selectedSeverityForCost}
      initialCategory={currentVehicleInfo.category}
      onNewInspection={() => navigate('/inspection/new')}
    />
  );
}

/* ─── History Page Wrapper ─── */
function HistoryPage() {
  const navigate = useNavigate();
  const { records, handleSelectRecord, loadHistory, historyLoading } = useAppState();

  return (
    <HistoryView
      records={records}
      onSelectRecord={(record) => {
        handleSelectRecord(record);
        navigate('/results/' + record.id);
      }}
      onNewInspection={() => navigate('/inspection/new')}
      onRefresh={loadHistory}
      loading={historyLoading}
    />
  );
}

/* ─── Architecture Page Wrapper ─── */
function ArchitecturePage() {
  const { health, healthLoading, setIsSpecsModalOpen } = useAppShellContext();
  const navigate = useNavigate();

  return (
    <ModelArchitectureView
      health={health}
      loading={healthLoading}
      onOpenModal={() => setIsSpecsModalOpen(true)}
      onNewInspection={() => navigate('/inspection/new')}
    />
  );
}

/* ─── Shared App State ─── */
interface AppStateValues {
  records: InspectionRecord[];
  currentAssessment: AssessmentResponse | null;
  currentVehicleInfo: {
    id: string;
    makeModel: string;
    category: VehicleCategory;
    previewUrl?: string;
  };
  selectedSeverityForCost: SeverityClass;
  historyLoading: boolean;
  handleAssessmentComplete: (
    result: AssessmentResponse,
    vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }
  ) => void;
  handleSelectRecord: (record: InspectionRecord) => void;
  handleSeverityCardClick: (severity: SeverityClass) => void;
  loadHistory: () => void;
}

let _appState: AppStateValues | null = null;

function useAppState(): AppStateValues {
  if (!_appState) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return _appState;
}

function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<InspectionRecord[]>(INITIAL_RECORDS);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [currentAssessment, setCurrentAssessment] = useState<AssessmentResponse | null>(null);
  const [currentVehicleInfo, setCurrentVehicleInfo] = useState<{
    id: string;
    makeModel: string;
    category: VehicleCategory;
    previewUrl?: string;
  }>({
    id: 'MH-12-AB-3042',
    makeModel: 'Honda City ZX',
    category: 'sedan',
  });
  const [selectedSeverityForCost, setSelectedSeverityForCost] = useState<SeverityClass>('moderate');

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      const data = await fetchAssessments();
      if (data && data.length > 0) {
        setRecords(data.map(convertAssessmentToRecord));
      }
    } catch (err) {
      console.warn('Could not load historical records from SQLite backend:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleAssessmentComplete = (
    result: AssessmentResponse,
    vehicleInfo: { id: string; makeModel: string; category: VehicleCategory; previewUrl?: string }
  ) => {
    setCurrentAssessment(result);
    setCurrentVehicleInfo(vehicleInfo);

    const newRecord = convertAssessmentToRecord(result);
    if (vehicleInfo.previewUrl) {
      newRecord.image_preview = vehicleInfo.previewUrl;
    }
    setRecords((prev) => [newRecord, ...prev.filter((r) => r.id !== newRecord.id)]);
  };

  const handleSelectRecord = async (record: InspectionRecord) => {
    try {
      const full = await fetchAssessmentById(record.id);
      setCurrentAssessment(full);
      setCurrentVehicleInfo({
        id: full.vehicle_id || record.vehicle_identifier,
        makeModel: full.vehicle_make_model || record.vehicle_make_model,
        category: full.vehicle_category || record.vehicle_category,
        previewUrl: full.image_path
          ? `http://127.0.0.1:8000/${full.image_path}`
          : record.image_preview,
      });
    } catch {
      const pseudoAssessment: AssessmentResponse = {
        success: true,
        assessment_id: record.id,
        media_type: 'image',
        filename: `${record.vehicle_identifier}.jpg`,
        timestamp: record.timestamp,
        vehicle_category: record.vehicle_category,
        overall_severity: record.predicted_class,
        predicted_class: record.predicted_class,
        confidence: record.confidence,
        class_probabilities: record.class_probabilities,
        inference_time_ms: record.inference_time_ms,
        target_architecture: 'MobileNetV2 (224x224 RGB)',
        is_trained_inference: true,
      };
      setCurrentAssessment(pseudoAssessment);
      setCurrentVehicleInfo({
        id: record.vehicle_identifier,
        makeModel: record.vehicle_make_model,
        category: record.vehicle_category,
        previewUrl: record.image_preview,
      });
    }
  };

  const handleSeverityCardClick = (severity: SeverityClass) => {
    setSelectedSeverityForCost(severity);
  };

  _appState = {
    records,
    currentAssessment,
    currentVehicleInfo,
    selectedSeverityForCost,
    historyLoading,
    handleAssessmentComplete,
    handleSelectRecord,
    handleSeverityCardClick,
    loadHistory,
  };

  return <>{children}</>;
}

/* ─── Loading Spinner ─── */
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-graphite">
      <Loader2 className="w-8 h-8 text-cobalt-400 animate-spin" />
    </div>
  );
}

/* ─── Root App Component ─── */
export const App: React.FC = () => {
  return (
    <AppStateProvider>
      <Routes>
        {/* Public Landing Page */}
        <Route
          path="/"
          element={
            <Suspense fallback={<PageLoader />}>
              <LandingPage />
            </Suspense>
          }
        />

        {/* Primary Application Shell */}
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inspection/new" element={<InspectPage />} />
          <Route path="/results/:id" element={<ResultsPage />} />
          <Route path="/inspection/results/:id" element={<ResultsPage />} />
          <Route path="/costs" element={<CostPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/model" element={<ArchitecturePage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />

          {/* Backward compatibility aliases */}
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/inspect" element={<InspectPage />} />
          <Route path="/app/results/:id" element={<ResultsPage />} />
          <Route path="/app/costs" element={<CostPage />} />
          <Route path="/app/history" element={<HistoryPage />} />
          <Route path="/app/architecture" element={<ArchitecturePage />} />
        </Route>

        {/* Fallback to homepage */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppStateProvider>
  );
};

export default App;
