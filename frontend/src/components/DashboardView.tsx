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
import { ActiveTab, BackendHealth, InspectionRecord } from '../types';
import { ModelBenchmarkCard } from './ModelBenchmarkCard';
import { RecentInspectionsTable } from './RecentInspectionsTable';
import { SpotlightCard } from './motion';

interface DashboardViewProps {
  health: BackendHealth | null;
  healthLoading: boolean;
  records: InspectionRecord[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenSpecs: () => void;
  onSelectRecord: (record: InspectionRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  health,
  healthLoading,
  records,
  onNavigate,
  onOpenSpecs,
  onSelectRecord,
}) => {
  const isReady = health?.model?.is_ready === true;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Editorial Command Center Header */}
      <SpotlightCard className="p-6 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08]">
                COMMAND CENTER
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-[#86868B] font-medium flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isReady ? 'bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.7)] animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {isReady ? 'MobileNetV2 Inference Ready' : 'Initializing Weights...'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Vehicle Damage Inspection & Repair Economics
            </h1>

            <p className="text-xs sm:text-sm text-[#86868B] leading-relaxed">
              Automated computer vision severity classification using a calibrated{' '}
              <strong className="text-white font-medium">MobileNetV2 (224×224 RGB)</strong> transfer
              learning model, integrated with an itemized repair cost comparison between Authorized
              Dealerships and Verified Multibrand Workshops.
            </p>
          </div>

          {/* Direct Primary Action Group */}
          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-center">
            <button
              type="button"
              onClick={() => onNavigate('new-inspection')}
              className="px-5 py-2.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-xs shadow-[0_0_20px_rgba(41,151,255,0.35)] flex items-center gap-2 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Initiate Inspection</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenSpecs}
              className="px-4 py-2.5 rounded-full border border-white/10 hover:bg-white/[0.04] text-[#86868B] hover:text-white font-medium text-xs transition-colors flex items-center gap-2"
            >
              <Cpu className="w-4 h-4 text-[#86868B]" />
              <span>Model Architecture</span>
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* Primary Telemetry & Performance Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Inference Engine
              </span>
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#30D158]">
                <Activity className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-mono">
                {isReady ? 'Active' : healthLoading ? 'Checking...' : 'Standby'}
              </h3>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#30D158] border border-emerald-500/20">
                ONLINE
              </span>
            </div>
          </div>
          <p className="text-xs text-[#86868B] mt-3 pt-3 border-t border-white/[0.06] leading-relaxed">
            MobileNetV2 • ~50ms warm CPU
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Held-Out Accuracy
              </span>
              <div className="p-2 rounded-xl bg-[#2997FF]/10 border border-[#2997FF]/20 text-[#2997FF]">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-mono">
                71.84%
              </h3>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#2997FF]/10 text-[#2997FF] border border-[#2997FF]/20">
                AUDITED
              </span>
            </div>
          </div>
          <p className="text-xs text-[#86868B] mt-3 pt-3 border-t border-white/[0.06] leading-relaxed">
            419 independent test samples (Macro F1: 66.3%)
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Classification Tiers
              </span>
              <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white">
                <Layers className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-mono">
                4 Classes
              </h3>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08]">
                SOFTMAX
              </span>
            </div>
          </div>
          <p className="text-xs text-[#86868B] mt-3 pt-3 border-t border-white/[0.06] leading-relaxed">
            Undamaged, Minor, Moderate, Severe
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Workshop Delta
              </span>
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#30D158]">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-mono">
                35% – 50%
              </h3>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#30D158] border border-emerald-500/20">
                INR SAVINGS
              </span>
            </div>
          </div>
          <p className="text-xs text-[#86868B] mt-3 pt-3 border-t border-white/[0.06] leading-relaxed">
            Authorized Dealership vs. Multibrand Workshop
          </p>
        </SpotlightCard>
      </section>

      {/* Model Benchmark Card */}
      <ModelBenchmarkCard />

      {/* Recent Inspections Table */}
      <RecentInspectionsTable
        records={records}
        onSelectRecord={onSelectRecord}
        onNewInspection={() => onNavigate('new-inspection')}
      />
    </div>
  );
};

export default DashboardView;
