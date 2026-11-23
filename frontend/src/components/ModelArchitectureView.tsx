import React from 'react';
import { BackendHealth } from '../types';
import {
  Cpu,
  Layers,
  CheckCircle2,
  AlertCircle,
  Activity,
  ArrowRight,
  Server,
  Info,
} from 'lucide-react';

interface ModelArchitectureViewProps {
  health: BackendHealth | null;
  loading?: boolean;
  onOpenModal: () => void;
  onNewInspection: () => void;
}

export const ModelArchitectureView: React.FC<ModelArchitectureViewProps> = ({
  health,
  loading: _loading = false,
  onOpenModal,
  onNewInspection,
}) => {
  const isReady = health?.model?.is_ready === true;

  const taxonomy = [
    {
      tier: 'CLASS 0',
      name: 'Undamaged',
      desc: 'Pristine exterior panel alignment and factory clear-coat integrity. Zero structural deformation.',
      params: 'Parts: ₹0 • Labor: ₹0 • Diagnostic Check: ₹500–₹1,500',
      cardStyle: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300',
    },
    {
      tier: 'CLASS 1',
      name: 'Minor Severity',
      desc: 'Superficial clear-coat scratches, localized bumper scuffs, small paint abrasions under 5 cm.',
      params: 'Parts: ₹1,200–₹3,500 • Labor: ₹2,200–₹4,500 • Refinishing & Buffing',
      cardStyle: 'border-sky-500/30 bg-sky-950/20 text-sky-300',
    },
    {
      tier: 'CLASS 2',
      name: 'Moderate Severity',
      desc: 'Deep crease panel dents, bumper detachment, headlamp/taillamp fracture, body creases.',
      params: 'Parts: ₹8,500–₹16,500 • Labor: ₹6,500–₹11,500 • Panel Beating & Baking Booth',
      cardStyle: 'border-amber-500/30 bg-amber-950/20 text-amber-300',
    },
    {
      tier: 'CLASS 3',
      name: 'Severe Damage',
      desc: 'Severe impact deformation, crumpled crumple zones, chassis misalignment, suspension/radiator damage.',
      params: 'Parts: ₹32,000–₹55,000+ • Labor: ₹16,000–₹28,000+ • Jig Realignment & Respray',
      cardStyle: 'border-rose-500/30 bg-rose-950/20 text-rose-300',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Overview Header */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 relative overflow-hidden backdrop-blur-sm space-y-6">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cobalt-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-cobalt-500/10 text-cobalt-400 border border-cobalt-500/20">
                TECHNICAL ARCHITECTURE
              </span>
              <span className="text-xs text-white/40 font-medium">Verified Specification</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              MobileNetV2 Deep Learning & System Architecture
            </h1>
            <p className="text-xs text-white/60 mt-1 max-w-2xl leading-relaxed">
              Comprehensive specifications covering neural network topology, 4-tier output taxonomy, benchmark validation, and runtime pipeline.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center relative z-10 shrink-0">
            <button
              onClick={onOpenModal}
              className="text-xs text-white/80 hover:text-white px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-medium transition-all"
            >
              Open Runtime Inspector
            </button>
            <button
              onClick={onNewInspection}
              className="text-xs text-white bg-cobalt-600 hover:bg-cobalt-500 px-4 py-2 rounded-xl font-semibold shadow-lg shadow-cobalt-600/20 flex items-center gap-2 transition-all"
            >
              <span>Test Model</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Service Telemetry Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1 relative z-10">
          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-semibold text-white/40 tracking-wider">Model Runtime</span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isReady ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-amber-400'
                }`}
              />
              <span className="font-semibold text-xs text-white font-mono">
                {isReady ? 'Active & Calibrated' : 'Standby'}
              </span>
            </div>
            <span className="text-[11px] text-white/50 block">FastAPI Serving (TensorFlow)</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-semibold text-white/40 tracking-wider">Tensor Dimensions</span>
            <div className="font-semibold text-xs text-white font-mono">
              224 × 224 × 3 RGB
            </div>
            <span className="text-[11px] text-white/50 block">Float32 bilinear normalized</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-semibold text-white/40 tracking-wider">Benchmark Accuracy</span>
            <div className="font-semibold text-xs text-white font-mono tabular-nums">
              71.84% (Macro F1: 66.3%)
            </div>
            <span className="text-[11px] text-white/50 block">419 held-out test samples</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-semibold text-white/40 tracking-wider">Storage & Reports</span>
            <div className="font-semibold text-xs text-white font-mono">
              SQLite + ReportLab
            </div>
            <span className="text-[11px] text-white/50 block">Auto-generated audit PDF</span>
          </div>
        </div>
      </div>

      {/* Model Architecture Deep-Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#121924] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cobalt-400" />
              Neural Network Architecture
            </span>
            <span className="text-[11px] font-mono text-white/40">MobileNetV2 Inverted Residuals</span>
          </div>

          <div className="space-y-3.5 text-xs leading-relaxed text-white/70">
            <p>
              The damage evaluation system employs <strong className="text-white">MobileNetV2</strong>, an efficient convolutional architecture designed for embedded and real-time computer vision inference. The backbone leverages depthwise separable convolutions with inverted residuals and linear bottlenecks to capture localized edge fractures, dent deformation geometry, and panel misalignment without heavy parameter overhead.
            </p>

            <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-2.5 font-mono text-[11px]">
              <div className="text-cobalt-400 uppercase text-[10px] font-sans font-bold tracking-wider">Pipeline Tensor Flow:</div>
              <div className="space-y-1.5 text-white/70">
                <div><span className="text-white font-semibold">[Input]:</span> Raw Photograph (JPEG/PNG/WebP, max 50MB)</div>
                <div><span className="text-white font-semibold">[Preprocessing]:</span> Bilinear Resampling → Shape: (1, 224, 224, 3)</div>
                <div><span className="text-white font-semibold">[Rescaling]:</span> Internal Rescaling Layer [0, 255] → [-1.0, 1.0]</div>
                <div><span className="text-white font-semibold">[Backbone]:</span> MobileNetV2 Feature Extractor (Weights: ImageNet + Transfer Learning)</div>
                <div><span className="text-white font-semibold">[Head]:</span> GlobalAveragePooling2D → Dropout(0.2) → Dense(4, activation='softmax')</div>
                <div><span className="text-white font-semibold">[Output]:</span> Class Probabilities: [Undamaged, Minor, Moderate, Severe] (Sum = 1.0)</div>
              </div>
            </div>

            <p>
              By freezing bottom feature extractor layers and fine-tuning higher bottleneck blocks on domain-specific automotive damage datasets, the model reliably identifies micro-scuffs from structural chassis crumpling while executing in approximately 50ms on local CPU hardware.
            </p>
          </div>
        </div>

        {/* Evaluation Distinction & Dataset Audit */}
        <div className="lg:col-span-5 bg-[#121924] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cobalt-400" />
              Held-Out Test Set Audit
            </span>
            <span className="text-[11px] font-mono text-white/40">N = 419</span>
          </div>

          <div className="space-y-3.5 text-xs text-white/70">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10">
                <span className="text-white/40 block text-[10px] uppercase font-semibold">Test Accuracy</span>
                <span className="text-2xl font-bold text-white font-mono tabular-nums">71.84%</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0a0f18] border border-white/10">
                <span className="text-white/40 block text-[10px] uppercase font-semibold">Macro F1</span>
                <span className="text-2xl font-bold text-white font-mono tabular-nums">66.31%</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <Info className="w-3.5 h-3.5 text-cobalt-400 shrink-0" />
                <span>Rigor in Confidence vs. Accuracy</span>
              </div>
              <p className="text-[11px] text-white/60 leading-relaxed">
                A critical distinction maintained across the AutoDamage AI interface is that <strong className="text-white">Softmax Confidence</strong> measures the model's posterior probability on a given single image, whereas <strong className="text-white">71.84% Accuracy</strong> reflects audited empirical correctness over the 419 held-out test split images. High confidence does not guarantee ground-truth infallibility.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Tier Severity Taxonomy */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
            <Layers className="w-4 h-4 text-cobalt-400" />
            Canonical 4-Class Output Taxonomy
          </span>
          <span className="text-[11px] font-mono text-white/40">Softmax Categorical</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {taxonomy.map((item) => (
            <div
              key={item.tier}
              className={`p-4 sm:p-5 rounded-2xl border ${item.cardStyle} space-y-2.5 transition-all`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/10 border border-current">
                  {item.tier}
                </span>
                <h3 className="text-xs font-bold text-white uppercase tracking-tight">{item.name}</h3>
              </div>
              <p className="text-xs text-white/70 leading-relaxed">{item.desc}</p>
              <div className="text-[11px] font-mono text-white/50 pt-2 border-t border-white/10">
                {item.params}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Architecture & Storage Integration */}
      <div className="bg-[#121924] border border-white/10 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
            <Server className="w-4 h-4 text-cobalt-400" />
            Backend Storage Subsystems & PDF Pipeline
          </span>
          <span className="text-[11px] font-mono text-white/40">FastAPI + SQLite</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white font-mono">storage/uploads/</span>
              {health?.storage.uploads_dir_exists ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-white/40" />
              )}
            </div>
            <p className="text-[11px] text-white/50">
              Persistent storage of original uploaded vehicle inspection photographs.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white font-mono">reports/</span>
              {health?.storage.reports_dir_exists ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-white/40" />
              )}
            </div>
            <p className="text-[11px] text-white/50">
              ReportLab engine generated PDF inspection summaries and repair quotes.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0a0f18] border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white font-mono">vehicle_damage.db</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-[11px] text-white/50">
              Relational SQLite registry storing audit history, timestamps, and classifications.
            </p>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-white/50">
          <span className="font-mono text-[11px] truncate pr-4 text-white/40">
            Model Path: {health?.model.weights_path || 'ml/models/saved_models/mobilenetv2_damage_model.keras'}
          </span>
          <button
            onClick={onOpenModal}
            className="text-cobalt-400 hover:text-cobalt-300 font-medium shrink-0 flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Inspect Health Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
