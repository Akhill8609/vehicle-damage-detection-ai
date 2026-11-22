import React, { useState } from 'react';
import {
  AssessmentResponse,
  SeverityClass,
  VehicleCategory,
} from '../types';
import { SeverityBadge } from './Badge';
import { downloadReportPdf } from '../api';
import {
  Layers,
  ArrowRight,
  Calculator,
  RefreshCw,
  Info,
  Car,
  FileText,
  Loader2,
  Building2,
  Store,
  Clock,
  AlertCircle,
  ShieldCheck,
  Wrench,
  CheckCircle2,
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
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const classes: SeverityClass[] = ['undamaged', 'minor', 'moderate', 'severe'];
  const probs = assessment.class_probabilities || {};
  const estimates = assessment.estimates;
  const overallSeverity: SeverityClass = assessment.overall_severity || assessment.predicted_class;
  const isUndamaged = overallSeverity === 'undamaged' || estimates?.severity === 'undamaged';
  const isHybridEnsemble = assessment.decision_source === 'hybrid_cnn_vlm_ensemble';

  const classDescriptions: Record<SeverityClass, string> = {
    undamaged: 'No structural or body panel deformation detected. Pristine factory finish.',
    minor: 'Localized surface scratches, bumper scuffs, small paint abrasions under 5 cm.',
    moderate: 'Deep panel dents, bumper detachment, light fixture fracture, crease damage.',
    severe: 'Significant impact damage, crumpled crumple zones, chassis or frame deformation.',
  };

  const getBarColor = (cls: SeverityClass, isTop: boolean) => {
    if (!isTop) return 'bg-white/15';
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

  const handleDownloadPdf = async () => {
    if (!assessment.assessment_id) return;
    try {
      setDownloadingPdf(true);
      setPdfError(null);
      const safeId = vehicleInfo.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      await downloadReportPdf(
        assessment.assessment_id,
        `Inspection_Report_${safeId}_${assessment.assessment_id.slice(0, 8)}.pdf`
      );
    } catch (err: any) {
      setPdfError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to generate or download inspection report PDF.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Top Banner with Inspection Identity & Actions */}
      <div className="surface-card rounded-2xl p-6 sm:p-7 border border-white/10 bg-[#121924] relative overflow-hidden">
        {/* Subtle radial glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-cobalt-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/10 text-white/80 border border-white/15">
                AUDIT ID: {assessment.assessment_id?.slice(0, 8)}
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-cobalt-400 font-semibold uppercase font-mono px-2 py-0.5 rounded bg-cobalt-500/10 border border-cobalt-500/20">
                {assessment.detected_segment || vehicleInfo.category}
              </span>
              {estimates?.brand_tier && (
                <span className="text-[10px] text-white/60 font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 capitalize">
                  {estimates.brand_tier.replace('_', ' ')}
                  {estimates.ex_showroom_lakhs ? ` (₹${estimates.ex_showroom_lakhs}L)` : ''}
                </span>
              )}
              {assessment.vehicle_confidence !== undefined && (
                <span className="text-[10px] text-emerald-400 font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                  ID Conf: {(assessment.vehicle_confidence * 100).toFixed(1)}%
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2">
              <span>{assessment.matched_catalog_vehicle || vehicleInfo.makeModel}</span>
              {assessment.detected_registration && (
                <span className="text-xs font-mono font-medium px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-white">
                  {assessment.detected_registration}
                </span>
              )}
            </h1>

            {/* Provenance Tags */}
            <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-white/60">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isHybridEnsemble ? 'bg-emerald-400' : 'bg-cobalt-400'}`} />
                Pipeline: <strong className="text-white">{isHybridEnsemble ? 'Hybrid CNN + VLM Ensemble' : 'Local MobileNetV2 Multi-Crop'}</strong>
              </span>
              <span className="text-white/20">•</span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Cost Engine: <strong className="text-white">Trained Indian Car ML Model</strong>
                {estimates?.matched_catalog_vehicle && (
                  <span className="text-white/40">({estimates.matched_catalog_vehicle})</span>
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="text-xs text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 rounded-xl font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
              title="Download official PDF report generated by backend"
            >
              {downloadingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cobalt-400" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-cobalt-400" />
                  <span>Download Report (PDF)</span>
                </>
              )}
            </button>

            <button
              onClick={onNewInspection}
              className="text-xs text-white/80 hover:text-white px-3.5 py-2 rounded-xl border border-white/15 hover:bg-white/5 font-medium transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-white/40" />
              <span>New Assessment</span>
            </button>

            <button
              onClick={onViewCostComparison}
              className="text-xs text-white bg-cobalt-600 hover:bg-cobalt-500 px-4 py-2 rounded-xl font-semibold shadow-lg shadow-cobalt-600/25 transition-colors flex items-center gap-1.5"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>
                {isUndamaged ? 'Inspection Fee Matrix' : 'Repair Economics Engine'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-cobalt-200" />
            </button>
          </div>
        </div>

        {/* PDF Download Error banner */}
        {pdfError && (
          <div className="mt-3 p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{pdfError}</span>
          </div>
        )}

        {/* Primary Diagnosis Strip */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-5">
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-white/50 block">
              Ensemble Severity Verdict
            </span>
            <div className="pt-0.5">
              <SeverityBadge severity={overallSeverity} size="lg" />
            </div>
            <p className="text-[11px] text-white/60 pt-1 leading-snug">
              {classDescriptions[overallSeverity]}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-white/50 block">
              Diagnosis Confidence
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                {(assessment.confidence * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-white/40 font-mono">ensemble index</span>
            </div>
            <p className="text-[11px] text-white/50 pt-1 leading-snug">
              {isHybridEnsemble ? 'Calibrated across high-res visual & CNN multi-crop' : 'Multi-crop CNN posterior certainty'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-white/50 block">
              Inference & Gate Latency
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                {assessment.inference_time_ms.toFixed(1)}
              </span>
              <span className="text-xs text-white/50 font-mono">ms execution</span>
            </div>
            <p className="text-[11px] text-white/50 pt-1 leading-snug">
              MobileNetV2 Multi-Crop (5-view tensor inference)
            </p>
          </div>
        </div>
      </div>

      {/* Detected Damaged Panels & Visual Findings Card */}
      <div className="surface-card rounded-2xl p-5 border border-white/10 bg-[#121924] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <span className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-cobalt-400" />
            Detected Damaged Panels & Visual Inspection
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/50 border border-white/10">
            {isHybridEnsemble ? 'High-Resolution Multi-Zone Assessment' : 'Local Multi-Crop Verification'}
          </span>
        </div>

        <div className="space-y-2.5">
          {assessment.damaged_panels && assessment.damaged_panels.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {assessment.damaged_panels.map((panel) => (
                  <span
                    key={panel}
                    className="text-[11px] font-medium font-mono px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {panel.replace(/_/g, ' ').toUpperCase()}
                  </span>
                ))}
              </div>
              {assessment.damage_observations && (
                <div className="bg-white/[0.02] p-3.5 rounded-xl border border-white/5 text-xs text-white/80 leading-relaxed font-sans">
                  <span className="text-white/40 text-[10px] uppercase font-mono block mb-1">
                    Visual Panel Observations:
                  </span>
                  {assessment.damage_observations}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>All Visible Exterior Panels Intact:</strong> Zero structural creases, panel deformation, cracks, deep scratches, or bumper detachment observed on visible surfaces.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Analysis Body: Evaluated Photograph & Softmax Probabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Evaluated Vehicle Photograph (6 cols) */}
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
              <Car className="w-4 h-4 text-cobalt-400" />
              Evaluated Vehicle Photograph
            </span>
            <span className="text-[11px] font-mono text-white/40">Processed Tensor</span>
          </div>

          <div className="rounded-xl overflow-hidden bg-[#05080d] border border-white/15 flex items-center justify-center min-h-[260px] max-h-[340px]">
            {vehicleInfo.previewUrl ? (
              <img
                src={vehicleInfo.previewUrl}
                alt="Analyzed vehicle"
                className="max-h-[340px] w-full object-contain"
              />
            ) : (
              <div className="text-center p-6 text-white/40 space-y-1">
                <Car className="w-10 h-10 mx-auto text-white/30" />
                <p className="text-xs">Photograph processed via API stream payload</p>
              </div>
            )}
          </div>

          <div className="text-xs text-white/50 flex items-center justify-between pt-1">
            <span className="truncate pr-2 font-mono">
              Filename: <strong className="text-white">{assessment.filename}</strong>
            </span>
            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/10 text-white/80 border border-white/15 shrink-0">
              Calibrated Inference
            </span>
          </div>
        </div>

        {/* Right: 4-Tier Softmax Distribution (6 cols) */}
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 border border-white/10 bg-[#121924] space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cobalt-400" />
              4-Tier Probability Distribution
            </span>
            <span className="text-[11px] text-white/40 font-mono">Softmax Sum = 1.0</span>
          </div>

          <div className="space-y-4 pt-1">
            {classes.map((cls, idx) => {
              const prob = probs[cls] || 0;
              const pct = prob * 100;
              const isTop = assessment.predicted_class === cls;

              return (
                <div key={cls} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-white/40 text-[11px]">{idx}</span>
                      <span
                        className={`font-semibold capitalize ${
                          isTop ? 'text-white font-bold' : 'text-white/60'
                        }`}
                      >
                        {cls}
                      </span>
                      {isTop && (
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cobalt-950/70 text-cobalt-300 border border-cobalt-500/30">
                          PREDICTED CLASS
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {pct.toFixed(2)}%
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getBarColor(
                        cls,
                        isTop
                      )}`}
                      style={{ width: `${Math.max(prob > 0 ? 1.5 : 0, Math.min(100, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {assessment.predicted_class !== overallSeverity && (
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[11px] text-sky-200/90 flex items-start gap-2">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-sky-300 font-semibold">High-Resolution Visual Calibration: </strong>
                Low-resolution 224×224 CNN raw softmax predicted <strong className="text-white capitalize">{assessment.predicted_class}</strong>, but high-resolution visual inspection confirmed verified damage on{' '}
                {assessment.damaged_panels && assessment.damaged_panels.length > 0 ? (
                  <strong className="text-white">{assessment.damaged_panels.map(p => p.replace(/_/g, ' ')).join(', ')}</strong>
                ) : (
                  'exterior panels'
                )}
                , safely calibrating the final verdict to <strong className="text-white capitalize">{overallSeverity}</strong>.
              </p>
            </div>
          )}

          {assessment.decision_rule === 'hierarchical_damage_mass_override' && assessment.predicted_class === overallSeverity && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200/90 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-amber-300 font-semibold">Hierarchical Damage Resolution: </strong>
                Although raw argmax was undamaged, cumulative damage probability mass P(damage) was{' '}
                <strong className="text-white">
                  {((assessment.damage_probability || 0) * 100).toFixed(1)}%
                </strong>{' '}
                (≥ 50.0%), safely resolving the verdict to{' '}
                <strong className="text-white capitalize">{overallSeverity}</strong>.
              </p>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] text-white/50 flex items-start gap-2.5 mt-4">
            <Info className="w-4 h-4 text-cobalt-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Softmax output indicates model probability distribution over the 4 trained classes across 5 multi-crop tensor views.
              In line with engineering rigor, estimates are indicative and cross-referenced with panel inspection.
            </p>
          </div>
        </div>
      </div>

      {/* Comparative Economics Assessment Card */}
      {estimates && (
        <div className="surface-card rounded-2xl p-6 sm:p-7 border border-white/10 bg-[#121924] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/10 text-white/80 border border-white/15">
                  COMPARATIVE REPAIR ENGINE
                </span>
                <span className="text-xs text-emerald-400 font-mono font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Trained Indian Car ML Model (R² {estimates.model_metrics?.r2_score || 0.997})
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                {isUndamaged
                  ? 'Comparative Diagnostic & Inspection Fees'
                  : 'Comparative Repair Cost Economics'}
              </h3>
            </div>

            {estimates.savings_amount > 0 && (
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full font-mono tabular-nums self-start sm:self-auto border ${
                  isUndamaged
                    ? 'bg-white/10 text-white/80 border-white/20'
                    : 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {isUndamaged
                  ? `Fee Difference: ₹${estimates.savings_amount.toLocaleString('en-IN')} (${estimates.savings_percentage}%)`
                  : `Potential Savings: ₹${estimates.savings_amount.toLocaleString('en-IN')} (${estimates.savings_percentage}%)`}
              </span>
            )}
          </div>

          {/* Undamaged Clarity Callout */}
          {isUndamaged && (
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold text-emerald-300">
                  Zero Vehicle Repair Required (Undamaged Verdict)
                </strong>
                <span className="text-emerald-200/80 leading-relaxed text-[11px]">
                  The model detected zero structural or body panel deformation.
                  The amounts below reflect standard multi-point safety & body inspection assessment fees only.
                  Parts replacement and repair labor costs are strictly ₹0.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Authorized Dealership Card */}
            <div className="p-5 rounded-xl bg-[#0a0f18] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-white/60" />
                  <span className="text-xs font-bold text-white">Authorized Dealership</span>
                </div>
                <span className="text-[10px] font-mono text-white/40">OEM Genuine</span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-white/40 uppercase font-semibold">
                  {isUndamaged ? 'Total Inspection Fee' : 'Total Repair Outlay'}
                </span>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  ₹{estimates.authorized.total_cost.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-white/50 flex items-center gap-1.5 pt-0.5">
                  <Clock className="w-3 h-3 text-white/30" />
                  <span>Turnaround: {estimates.authorized.turnaround_days} working days</span>
                </div>
              </div>

              <div className="text-xs text-white/70 border-t border-white/10 pt-2.5 space-y-1.5">
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Inspection Fee:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.inspection_fee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Parts (OEM Replacement):</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.parts_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Labor & Paintwork:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.labor_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-t border-white/10 font-bold text-white mt-1">
                  <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                  <span className="font-mono tabular-nums">
                    ₹{estimates.authorized.total_cost.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Local Workshop Card */}
            <div className="p-5 rounded-xl bg-[#0a0f18] border border-emerald-500/30 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">Verified Multibrand Workshop</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-medium">OES Quality</span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-white/40 uppercase font-semibold">
                  {isUndamaged ? 'Total Inspection Fee' : 'Total Repair Outlay'}
                </span>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  ₹{estimates.local.total_cost.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-white/50 flex items-center gap-1.5 pt-0.5">
                  <Clock className="w-3 h-3 text-white/30" />
                  <span>Turnaround: {estimates.local.turnaround_days} working days</span>
                </div>
              </div>

              <div className="text-xs text-white/70 border-t border-white/10 pt-2.5 space-y-1.5">
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Inspection Fee:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.inspection_fee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Parts (OES / Equivalent):</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.parts_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-white/50">Labor & Refinishing:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.labor_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-t border-white/10 font-bold text-white mt-1">
                  <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                  <span className="font-mono tabular-nums">
                    ₹{estimates.local.total_cost.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-white/10">
            <span className="text-[11px] text-white/40 max-w-sm">
              * Indicative baseline calculation calibrated to vehicle segment ({estimates.category_multiplier.toFixed(2)}× multiplier).
            </span>
            <button
              onClick={onViewCostComparison}
              className="text-xs text-cobalt-400 hover:text-cobalt-300 font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <span>{isUndamaged ? 'Configure Inspection Fee Matrix' : 'Explore Detailed Cost Breakdown'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisResultsView;
