import React from 'react';
import {
  PlusCircle,
  Cpu,
  Layers,
  Activity,
  CheckCircle2,
  TrendingDown,
  ArrowRight,
} from 'lucide-react';
import { ActiveTab, BackendHealth, InspectionRecord, SeverityClass } from '../types';
import { StatsCard } from './StatsCard';
import { ModelBenchmarkCard } from './ModelBenchmarkCard';
import { SeverityGrid } from './SeverityGrid';
import { RecentInspectionsTable } from './RecentInspectionsTable';

interface DashboardViewProps {
  health: BackendHealth | null;
  healthLoading: boolean;
  records: InspectionRecord[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenSpecs: () => void;
  onSelectRecord: (record: InspectionRecord) => void;
  onSelectSeverityFilter?: (severity: SeverityClass) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  health,
  healthLoading,
  records,
  onNavigate,
  onOpenSpecs,
  onSelectRecord,
  onSelectSeverityFilter,
}) => {
  const isReady = health?.model?.is_ready === true;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Editorial Command Center Header */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 border-white/10 bg-[#121924] relative overflow-hidden">
        {/* Subtle radial cobalt background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cobalt-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-white/10 text-white/80 border border-white/15">
                COMMAND CENTER
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-white/60 font-medium flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isReady ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {isReady ? 'MobileNetV2 Inference Ready' : 'Initializing Weights...'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Vehicle Damage Inspection & Repair Economics
            </h1>

            <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
              Automated computer vision severity classification using a calibrated{' '}
              <strong className="text-white font-medium">MobileNetV2 (224×224 RGB)</strong> transfer
              learning model, integrated with an itemized repair cost comparison between Authorized
              Dealerships and Verified Multibrand Workshops.
            </p>
          </div>

          {/* Direct Primary Action Group */}
          <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-center">
            <button
              onClick={() => onNavigate('new-inspection')}
              className="px-4 py-2.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white font-semibold text-xs shadow-lg shadow-cobalt-600/25 flex items-center gap-2 transition-all active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Initiate Inspection</span>
              <ArrowRight className="w-3.5 h-3.5 text-cobalt-200" />
            </button>

            <button
              onClick={onOpenSpecs}
              className="px-3.5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 hover:bg-white/5 text-white/80 hover:text-white font-medium text-xs transition-colors flex items-center gap-2"
            >
              <Cpu className="w-4 h-4 text-white/50" />
              <span>Model Architecture</span>
            </button>
          </div>
        </div>
      </section>

      {/* Primary Telemetry & Performance Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatsCard
          title="Inference Engine"
          value={isReady ? 'Active' : healthLoading ? 'Checking...' : 'Standby'}
          subtitle={isReady ? 'MobileNetV2 • ~50ms warm CPU' : 'FastAPI inference service'}
          icon={<Activity className="w-4 h-4 text-emerald-400" />}
          iconBgColor="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300"
          badge={{
            text: isReady ? 'ONLINE' : 'PENDING',
            variant: isReady ? 'success' : 'warning',
          }}
        />

        <StatsCard
          title="Held-Out Accuracy"
          value="71.84%"
          subtitle="419 independent test samples (Macro F1: 66.3%)"
          icon={<CheckCircle2 className="w-4 h-4 text-cobalt-400" />}
          iconBgColor="bg-cobalt-950/60 border border-cobalt-500/30 text-cobalt-300"
          badge={{
            text: 'AUDITED',
            variant: 'info',
          }}
        />

        <StatsCard
          title="Classification Tiers"
          value="4 Classes"
          subtitle="Undamaged, Minor, Moderate, Severe"
          icon={<Layers className="w-4 h-4 text-white/80" />}
          iconBgColor="bg-white/10 border border-white/15 text-white"
          badge={{
            text: 'SOFTMAX',
            variant: 'neutral',
          }}
        />

        <StatsCard
          title="Workshop Delta"
          value="35% – 50%"
          subtitle="Authorized Dealership vs. Multibrand Workshop"
          icon={<TrendingDown className="w-4 h-4 text-emerald-400" />}
          iconBgColor="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300"
          badge={{
            text: 'INR MATRIX',
            variant: 'success',
          }}
        />
      </section>

      {/* Held-Out Benchmark Baseline Card */}
      <section>
        <ModelBenchmarkCard />
      </section>

      {/* Canonical 4 Severity Classes Breakdown */}
      <section>
        <SeverityGrid onSelectSeverity={onSelectSeverityFilter} />
      </section>

      {/* Recent Inspections Log */}
      <section>
        <RecentInspectionsTable
          records={records}
          onSelectRecord={onSelectRecord}
          onNewInspection={() => onNavigate('new-inspection')}
        />
      </section>
    </div>
  );
};

export default DashboardView;
