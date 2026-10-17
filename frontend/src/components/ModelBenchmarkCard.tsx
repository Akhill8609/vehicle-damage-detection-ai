import React from 'react';
import { Award, CheckCircle, Info, Layers } from 'lucide-react';

export const ModelBenchmarkCard: React.FC = () => {
  return (
    <div className="surface-card rounded-2xl p-6 border-slate-200 bg-gradient-to-br from-white via-white to-slate-50 relative overflow-hidden">
      {/* Background Accent Element */}
      <div className="absolute top-0 right-0 -mt-6 -mr-6 w-48 h-48 bg-electric-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="badge-pill bg-electric-50 text-electric-700 border border-electric-200">
              <Award className="w-3.5 h-3.5 text-electric-600" />
              Verified Benchmark Evaluation
            </span>
            <span className="text-xs text-slate-400 font-medium">Independent Held-Out Test Set</span>
          </div>
          <h3 className="text-lg font-bold text-navy-950 tracking-tight">
            MobileNetV2 Deep Learning Baseline
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluated on Gatech insurance claims distribution with SHA-256 deduplication.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-mono border border-slate-200 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            224 × 224 px RGB
          </span>
        </div>
      </div>

      {/* Benchmark Metric Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-5">
        {/* Test Accuracy */}
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Test Accuracy</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-navy-950 tracking-tight">71.84%</span>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
              <CheckCircle className="w-3 h-3" /> Audited
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Overall 4-class accuracy on held-out split</p>
        </div>

        {/* Macro F1 */}
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Macro F1-Score</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-navy-950 tracking-tight">66.31%</span>
            <span className="text-xs font-semibold text-electric-600">Balanced</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Harmonic mean accounting for class imbalance</p>
        </div>

        {/* Held-out Test Samples */}
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Test Set Size</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-navy-950 tracking-tight">419</span>
            <span className="text-xs text-slate-500">samples</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Isolated test images (zero leak training)</p>
        </div>
      </div>

      {/* Critical Academic & Scientific Disclaimer */}
      <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-start gap-3 text-xs text-slate-600">
        <Info className="w-4 h-4 text-electric-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-navy-900 font-semibold">Evaluation Distinction:</strong> The figures above represent the
          scientifically validated offline generalization metrics on the 419 held-out test samples.
          Individual real-time image predictions output specific <em>softmax confidence probabilities</em>,
          which indicate model certainty rather than ground-truth correctness.
        </p>
      </div>
    </div>
  );
};
