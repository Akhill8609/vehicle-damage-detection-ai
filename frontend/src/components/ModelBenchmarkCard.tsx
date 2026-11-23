import React from 'react';
import { CheckCircle, Info, Layers, Cpu } from 'lucide-react';
import { SpotlightCard } from './motion';

export const ModelBenchmarkCard: React.FC = () => {
  return (
    <SpotlightCard className="p-6 sm:p-7 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08] flex items-center gap-1.5">
              <Cpu className="w-3 h-3 text-[#2997FF]" />
              EVALUATION BENCHMARK
            </span>
            <span className="text-xs text-[#86868B] font-medium">Independent Held-Out Test Split</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
            MobileNetV2 Transfer Learning Architecture
          </h3>
          <p className="text-xs text-[#86868B]">
            Trained and audited across GaTech insurance claim distributions with SHA-256 deduplication.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/[0.04] text-white px-3 py-1 rounded-full font-mono border border-white/[0.08] flex items-center gap-1.5 tabular-nums">
            <Layers className="w-3.5 h-3.5 text-[#2997FF]" />
            224 × 224 RGB
          </span>
        </div>
      </div>

      {/* Benchmark Metric Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-4">
        {/* Test Accuracy */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
          <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block">
            Held-Out Accuracy
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono tabular-nums">
              71.84%
            </span>
            <span className="text-xs font-medium text-[#30D158] flex items-center gap-0.5 font-mono">
              <CheckCircle className="w-3 h-3" /> Audited
            </span>
          </div>
          <p className="text-[11px] text-[#86868B] mt-1">4-class global accuracy on unseen split</p>
        </div>

        {/* Macro F1 */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
          <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block">
            Macro F1-Score
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono tabular-nums">
              66.31%
            </span>
            <span className="text-xs font-medium text-[#86868B] font-mono">Balanced</span>
          </div>
          <p className="text-[11px] text-[#86868B] mt-1">Unweighted harmonic mean across classes</p>
        </div>

        {/* Held-out Test Samples */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
          <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block">
            Test Sample Corpus
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono tabular-nums">
              419
            </span>
            <span className="text-xs text-[#86868B] font-mono">samples</span>
          </div>
          <p className="text-[11px] text-[#86868B] mt-1">Zero-leak test split isolated prior to training</p>
        </div>
      </div>

      {/* Academic & Scientific Transparency Notice */}
      <div className="p-3.5 rounded-xl bg-[#2997FF]/10 border border-[#2997FF]/20 flex items-start gap-2.5 text-xs text-[#2997FF]">
        <Info className="w-4 h-4 text-[#2997FF] shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[11px] text-white/80">
          <strong className="text-white font-semibold">Evaluation Transparency:</strong> The benchmark metrics denote
          offline generalization performance on the 419 isolated test samples. Real-time inference produces
          <em> softmax probabilities</em> indicating confidence on that individual photograph.
        </p>
      </div>
    </SpotlightCard>
  );
};

export default ModelBenchmarkCard;
