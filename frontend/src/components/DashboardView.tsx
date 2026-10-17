import React from 'react';
import {
  PlusCircle,
  Cpu,
  Sparkles,
  ShieldCheck,
  Receipt,
  Layers,
  Activity,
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
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Hero Header Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 text-white p-8 sm:p-10 shadow-lg border border-slate-800">
        {/* Subtle decorative glow accents */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 bg-electric-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-electric-300 border border-white/15 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-electric-400" />
            <span>Autonomous Automotive Computer Vision • IEEE PBL Standard</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Intelligent Vehicle Damage Assessment & Comparative Repair Estimation
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl">
            Automated severity diagnosis powered by a trained <strong className="text-white font-semibold">MobileNetV2</strong> deep learning
            model ($224 \times 224$ px RGB), paired with algorithmic repair cost benchmarking across
            Authorized Dealership Service Centers and Local Multibrand Workshops.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('new-inspection')}
              className="px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-semibold text-xs shadow-md shadow-electric-600/30 flex items-center gap-2 transition-all active:scale-98"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Start New Inspection</span>
            </button>

            <button
              onClick={onOpenSpecs}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs border border-white/20 backdrop-blur-sm flex items-center gap-2 transition-all"
            >
              <Cpu className="w-4 h-4 text-electric-300" />
              <span>Inspect Model Specs</span>
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Metrics Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Inference Engine"
          value={isReady ? 'Active' : healthLoading ? 'Checking...' : 'Offline'}
          subtitle={isReady ? 'MobileNetV2 (0.6s cold, 50ms warm)' : 'Pending server startup'}
          icon={<Activity className="w-5 h-5 text-emerald-600" />}
          iconBgColor="bg-emerald-50"
          badge={{
            text: isReady ? 'v1.0 Ready' : 'Standby',
            variant: isReady ? 'success' : 'warning',
          }}
        />

        <StatsCard
          title="Hold-Out Accuracy"
          value="71.84%"
          subtitle="Audited across 419 benchmark test samples"
          icon={<ShieldCheck className="w-5 h-5 text-electric-600" />}
          iconBgColor="bg-electric-50"
          badge={{
            text: 'Macro F1: 66.3%',
            variant: 'info',
          }}
        />

        <StatsCard
          title="Classification Tiers"
          value="4 Classes"
          subtitle="Undamaged, Minor, Moderate, Severe"
          icon={<Layers className="w-5 h-5 text-navy-700" />}
          iconBgColor="bg-slate-100"
          badge={{
            text: 'Softmax',
            variant: 'neutral',
          }}
        />

        <StatsCard
          title="Comparative Savings"
          value="35% – 50%"
          subtitle="Authorized OEM vs. Local Multibrand"
          icon={<Receipt className="w-5 h-5 text-amber-600" />}
          iconBgColor="bg-amber-50"
          badge={{
            text: 'INR Formula',
            variant: 'warning',
          }}
        />
      </section>

      {/* Model Benchmark Card (Strict Distinction Between Benchmark & Inference) */}
      <section>
        <ModelBenchmarkCard />
      </section>

      {/* 4 Canonical Severity Classes Breakdown */}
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
