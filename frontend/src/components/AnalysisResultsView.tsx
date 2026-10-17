import React from 'react';
import {
  AssessmentResponse,
  SeverityClass,
  VehicleCategory
} from '../types';
import { SeverityBadge } from './Badge';
import {
  Layers,
  ArrowRight,
  Calculator,
  RefreshCw,
  Info,
  Car,
} from 'lucide-react';

interface AnalysisResultsViewProps {
  assessment: AssessmentResponse;
  vehicleInfo: {
    id: string;
    makeModel: string;
    category: VehicleCategory;
    previewUrl?: string;
  };
  onViewCostComparison: () => void;
  onNewInspection: () => void;
}

export const AnalysisResultsView: React.FC<AnalysisResultsViewProps> = ({
  assessment,
  vehicleInfo,
  onViewCostComparison,
  onNewInspection,
}) => {
  const classes: SeverityClass[] = ['undamaged', 'minor', 'moderate', 'severe'];
  const probs = assessment.class_probabilities || {};

  const classDescriptions: Record<SeverityClass, string> = {
    undamaged: 'No structural or body panel deformation detected. Pristine factory finish.',
    minor: 'Localized surface scratches, bumper scuffs, small paint abrasions under 5 cm.',
    moderate: 'Deep panel dents, bumper detachment, light fixture fracture, crease damage.',
    severe: 'Significant impact damage, crumpled crumple zones, chassis or frame deformation.',
  };

  const getBarColor = (cls: SeverityClass, isTop: boolean) => {
    if (!isTop) return 'bg-slate-200';
    switch (cls) {
      case 'undamaged':
        return 'bg-emerald-500';
      case 'minor':
        return 'bg-sky-500';
      case 'moderate':
        return 'bg-amber-500';
      case 'severe':
        return 'bg-rose-500';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Top Banner with Verdict */}
      <div className="surface-card rounded-2xl p-6 border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-mono text-slate-500">ID: {assessment.assessment_id?.slice(0, 8)}...</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 capitalize">{vehicleInfo.category} segment</span>
            </div>
            <h2 className="text-2xl font-bold text-navy-950 flex items-center gap-3">
              <span>{vehicleInfo.id}</span>
              <span className="text-sm font-normal text-slate-500">({vehicleInfo.makeModel})</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onNewInspection}
              className="text-xs text-slate-600 hover:text-navy-950 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>New Assessment</span>
            </button>

            <button
              onClick={onViewCostComparison}
              className="text-xs text-white bg-electric-600 hover:bg-electric-700 px-4 py-2 rounded-xl font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Calculator className="w-4 h-4" />
              <span>Comparative Repair Estimates</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Primary Severity Verdict Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-semibold uppercase text-slate-400">Classified Severity</span>
            <div>
              <SeverityBadge severity={assessment.predicted_class} size="lg" />
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              {classDescriptions[assessment.predicted_class]}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-semibold uppercase text-slate-400">Model Confidence</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-navy-950 font-mono">
                {Math.round(assessment.confidence * 100)}%
              </span>
              <span className="text-xs text-slate-500">softmax max</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Certainty index for this image input
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[11px] font-semibold uppercase text-slate-400">Inference Latency</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-navy-950 font-mono">
                {Math.round(assessment.inference_time_ms)}
              </span>
              <span className="text-xs text-slate-500">ms execution</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              MobileNetV2 ($224 \times 224$ float32 input)
            </p>
          </div>
        </div>
      </div>

      {/* Main Analysis Body: Photo & Probability Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Input Image */}
        <div className="surface-card rounded-2xl p-5 border-slate-200 space-y-3">
          <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Car className="w-4 h-4 text-electric-600" />
            Evaluated Vehicle Imagery
          </h3>

          <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center min-h-[260px] max-h-[340px]">
            {vehicleInfo.previewUrl ? (
              <img
                src={vehicleInfo.previewUrl}
                alt="Analyzed vehicle"
                className="max-h-[340px] w-auto object-contain"
              />
            ) : (
              <div className="text-center p-6 text-slate-400">
                <Car className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <span className="text-xs">Photograph processed directly via API payload</span>
              </div>
            )}
          </div>

          <div className="text-xs text-slate-500 flex items-center justify-between pt-1">
            <span>Filename: <strong className="text-navy-900 font-mono">{assessment.filename}</strong></span>
            <span className="badge-pill bg-slate-100 text-slate-700">Trained Weights Inference</span>
          </div>
        </div>

        {/* Right: 4-Class Softmax Probability Distribution */}
        <div className="surface-card rounded-2xl p-5 border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Layers className="w-4 h-4 text-electric-600" />
              4-Tier Probability Distribution
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Softmax Sum = 1.0</span>
          </div>

          <div className="space-y-4 pt-1">
            {classes.map((cls, idx) => {
              const prob = probs[cls] || 0;
              const pct = Math.round(prob * 100);
              const isTop = assessment.predicted_class === cls;

              return (
                <div key={cls} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400 text-[11px]">{idx}</span>
                      <span className={`font-semibold capitalize ${isTop ? 'text-navy-950' : 'text-slate-600'}`}>
                        {cls}
                      </span>
                      {isTop && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-electric-100 text-electric-800">
                          Top Match
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-navy-950">
                      {(prob * 100).toFixed(2)}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getBarColor(cls, isTop)}`}
                      style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Academic distinction note */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500 flex items-start gap-2 mt-4">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <p>
              Softmax outputs represent model probability over the 4 trained classes.
              Always cross-reference with visual damage extent before final repair quotation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
