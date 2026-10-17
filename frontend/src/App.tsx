import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  AssessmentResponse,
  BackendHealth,
  InspectionRecord,
  SeverityClass,
  VehicleCategory,
} from './types';
import { fetchBackendHealth, fetchAssessments, fetchAssessmentById } from './api';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { NewInspectionView } from './components/NewInspectionView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { CostComparisonView } from './components/CostComparisonView';
import { HistoryView } from './components/HistoryView';
import { SystemStatusModal } from './components/SystemStatusModal';
import { Sparkles, Camera } from 'lucide-react';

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
  vehicle_identifier: item.vehicle_id || item.vehicle_identifier || 'VEH-UNKNOWN',
  vehicle_make_model: item.vehicle_make_model || 'Vehicle (Standard)',
  vehicle_category: item.vehicle_category || 'sedan',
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

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isSpecsModalOpen, setIsSpecsModalOpen] = useState<boolean>(false);

  const [records, setRecords] = useState<InspectionRecord[]>(INITIAL_RECORDS);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);

  // Active Assessment for results & cost views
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

  const loadHealth = async () => {
    try {
      setHealthLoading(true);
      const data = await fetchBackendHealth();
      setHealth(data);
      setHealthError(null);
    } catch (err: any) {
      const msg = err?.message || 'Failed to reach FastAPI backend service';
      setHealthError(msg);
    } finally {
      setHealthLoading(false);
    }
  };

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
    loadHealth();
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
    setActiveTab('analysis-results');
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
      // Fallback to record representation in state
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

    setActiveTab('analysis-results');
  };

  const [selectedSeverityForCost, setSelectedSeverityForCost] = useState<SeverityClass>('moderate');

  const handleSeverityCardClick = (severity: SeverityClass) => {
    setSelectedSeverityForCost(severity);
    setActiveTab('cost-comparison');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-navy-900 flex flex-col font-sans selection:bg-electric-600 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        healthLoading={healthLoading}
        healthError={healthError}
        onRefreshHealth={loadHealth}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {activeTab === 'dashboard' && (
          <DashboardView
            health={health}
            healthLoading={healthLoading}
            records={records}
            onNavigate={setActiveTab}
            onOpenSpecs={() => setIsSpecsModalOpen(true)}
            onSelectRecord={handleSelectRecord}
            onSelectSeverityFilter={handleSeverityCardClick}
          />
        )}

        {activeTab === 'new-inspection' && (
          <NewInspectionView
            onAssessmentComplete={handleAssessmentComplete}
            onCancel={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'analysis-results' && (
          currentAssessment ? (
            <AnalysisResultsView
              assessment={currentAssessment}
              vehicleInfo={currentVehicleInfo}
              onViewCostComparison={() => setActiveTab('cost-comparison')}
              onNewInspection={() => setActiveTab('new-inspection')}
            />
          ) : (
            <div className="max-w-xl mx-auto surface-card rounded-2xl p-8 border-slate-200 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-electric-50 text-electric-600 flex items-center justify-center mx-auto">
                <Camera className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-950">No Active Inspection Loaded</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Upload an authentic vehicle photograph in New Inspection to evaluate damage severity with our trained MobileNetV2 model.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('new-inspection')}
                className="px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-xs inline-flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Initiate New Inspection</span>
              </button>
            </div>
          )
        )}

        {activeTab === 'cost-comparison' && (
          <CostComparisonView
            initialSeverity={currentAssessment?.predicted_class || selectedSeverityForCost}
            initialCategory={currentVehicleInfo.category}
            onNewInspection={() => setActiveTab('new-inspection')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            records={records}
            onSelectRecord={handleSelectRecord}
            onNewInspection={() => setActiveTab('new-inspection')}
            onRefresh={loadHistory}
            loading={historyLoading}
          />
        )}

        {activeTab === 'system-specs' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="surface-card rounded-2xl p-6 border-slate-200">
              <h2 className="text-xl font-bold text-navy-950 mb-1">Architecture & Deep Learning Specs</h2>
              <p className="text-xs text-slate-500">
                Detailed runtime parameters and storage configurations.
              </p>
            </div>
            <div className="surface-card rounded-2xl p-6 border-slate-200">
              <button
                onClick={() => setIsSpecsModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-electric-600 text-white text-xs font-semibold"
              >
                Open System Inspector Modal
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            Intelligent Vehicle Damage Detection & Comparative Cost Estimation • University PBL Engineering Project
          </p>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>MobileNetV2 (224×224 RGB)</span>
            <span>FastAPI Backend</span>
            <span>SQLite Database</span>
            <span>ReportLab PDF Engine</span>
            <span>React + TypeScript</span>
          </div>
        </div>
      </footer>

      {/* System Status Modal */}
      <SystemStatusModal
        isOpen={isSpecsModalOpen}
        onClose={() => setIsSpecsModalOpen(false)}
        health={health}
        loading={healthLoading}
        error={healthError}
      />
    </div>
  );
};
export default App;
