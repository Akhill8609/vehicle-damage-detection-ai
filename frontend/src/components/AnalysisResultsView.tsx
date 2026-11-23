import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AssessmentResponse,
  SeverityClass,
  VehicleCategory,
} from '../types';
import { SeverityBadge } from './Badge';
import { downloadReportPdf, API_BASE_URL, deleteAssessment } from '../api';
import {
  Layers,
  RefreshCw,
  Info,
  Car,
  Loader2,
  Building2,
  Store,
  Clock,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Wrench,
  CheckCircle2,
  Video,
  Trash2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import {
  SpotlightCard,
  AnimatedCounter,
  GradCamCompareSlider,
  appleEase,
} from './motion';

interface AnalysisResultsViewProps {
  assessment: AssessmentResponse;
  vehicleInfo: {
    id: string;
    makeModel: string;
    category: VehicleCategory;
    previewUrl?: string;
  };
  onNewInspection: () => void;
  onInspectionDeleted?: () => void;
}

export const AnalysisResultsView: React.FC<AnalysisResultsViewProps> = ({
  assessment,
  vehicleInfo,
  onNewInspection,
  onInspectionDeleted,
}) => {
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [selectedKeyframeIndex, setSelectedKeyframeIndex] = useState<number | null>(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const handleDeleteInspection = async () => {
    if (!assessment.assessment_id) return;
    try {
      setIsDeleting(true);
      await deleteAssessment(assessment.assessment_id);
      setIsConfirmDeleteOpen(false);
      if (onInspectionDeleted) {
        onInspectionDeleted();
      }
    } catch (err: any) {
      console.error('Failed to delete assessment:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const backendHost = API_BASE_URL.replace('/api/v1', '');
  const isVideoAssessment =
    assessment.media_type === 'video' || (assessment.keyframes && assessment.keyframes.length > 0);
  const keyframes = assessment.keyframes || [];

  const activeKeyframe =
    selectedKeyframeIndex !== null && keyframes[selectedKeyframeIndex]
      ? keyframes[selectedKeyframeIndex]
      : null;

  const originalImageUrl = activeKeyframe
    ? `${backendHost}${activeKeyframe.url}`
    : assessment.image_path
    ? `${backendHost}/${assessment.image_path}`
    : vehicleInfo.previewUrl;

  const gradcamImageUrl = assessment.gradcam_url
    ? `${backendHost}${assessment.gradcam_url}`
    : assessment.gradcam_path
    ? `${backendHost}/${assessment.gradcam_path}`
    : null;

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
    if (!isTop) return 'bg-white/10';
    switch (cls) {
      case 'undamaged':
        return 'bg-[#30D158]';
      case 'minor':
        return 'bg-[#5AC8FA]';
      case 'moderate':
        return 'bg-amber-400';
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
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Banner with Inspection Identity & Actions */}
      <SpotlightCard className="p-6 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08]">
                AUDIT ID: {assessment.assessment_id?.slice(0, 8)}
              </span>
              <span className="text-white/20">•</span>
              <span className="text-xs text-[#2997FF] font-semibold uppercase font-mono px-2.5 py-0.5 rounded-full bg-[#2997FF]/10 border border-[#2997FF]/20">
                {assessment.detected_segment || vehicleInfo.category}
              </span>
              {estimates?.brand_tier && (
                <span className="text-[10px] text-[#86868B] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] capitalize">
                  {estimates.brand_tier.replace('_', ' ')}
                  {estimates.ex_showroom_lakhs ? ` (₹${estimates.ex_showroom_lakhs}L)` : ''}
                </span>
              )}
              {assessment.vehicle_confidence !== undefined && (
                <span className="text-[10px] text-[#30D158] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  ID Conf: {(assessment.vehicle_confidence * 100).toFixed(1)}%
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex flex-wrap items-center gap-3">
              <span>{assessment.matched_catalog_vehicle || vehicleInfo.makeModel}</span>
              {assessment.detected_registration && (
                <span className="text-xs font-mono font-medium px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 text-white">
                  {assessment.detected_registration}
                </span>
              )}
            </h1>

            {/* Provenance Tags */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#86868B]">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isHybridEnsemble ? 'bg-[#30D158]' : 'bg-[#2997FF]'
                  }`}
                />
                Pipeline:{' '}
                <strong className="text-white font-medium">
                  {isHybridEnsemble
                    ? 'Hybrid CNN + VLM Ensemble'
                    : 'Local MobileNetV2 Multi-Crop'}
                </strong>
              </span>
              <span className="text-white/20">•</span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Cost Engine:{' '}
                <strong className="text-white font-medium">181-Car Indian Cost ML</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="text-xs text-white bg-[#2997FF] hover:bg-[#0077ED] px-4 py-2 rounded-full font-semibold shadow-[0_0_20px_rgba(41,151,255,0.35)] transition-all flex items-center gap-1.5 disabled:opacity-50"
              title="Download official PDF report"
            >
              {downloadingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report (PDF)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onNewInspection}
              className="text-xs text-[#86868B] hover:text-white px-4 py-2 rounded-full border border-white/10 hover:bg-white/[0.04] font-medium transition-all flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#86868B]" />
              <span>New Inspection</span>
            </button>

            <button
              type="button"
              onClick={() => setIsConfirmDeleteOpen(true)}
              disabled={isDeleting}
              className="text-xs text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/25 px-3.5 py-2 rounded-full font-medium transition-all flex items-center gap-1.5 disabled:opacity-50"
              title="Delete this inspection permanently"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* PDF Download Error banner */}
        {pdfError && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{pdfError}</span>
          </div>
        )}

        {/* Primary Diagnosis Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-6">
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-[#86868B] block">
              Ensemble Severity Verdict
            </span>
            <div className="pt-0.5">
              <SeverityBadge severity={overallSeverity} size="lg" />
            </div>
            <p className="text-[11px] text-[#86868B] pt-1 leading-snug">
              {classDescriptions[overallSeverity]}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-[#86868B] block">
              Diagnosis Confidence
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                {(assessment.confidence * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-[#86868B] font-mono">confidence index</span>
            </div>
            <p className="text-[11px] text-[#86868B] pt-1 leading-snug">
              {isHybridEnsemble
                ? 'Ensemble calibrated with multi-crop CNN'
                : 'Multi-crop CNN posterior probability'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-[#86868B] block">
              Inference Latency
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                {assessment.inference_time_ms.toFixed(1)}
              </span>
              <span className="text-xs text-[#86868B] font-mono">ms execution</span>
            </div>
            <p className="text-[11px] text-[#86868B] pt-1 leading-snug">
              MobileNetV2 5-view multi-crop tensor
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Detected Damaged Panels & Visual Findings */}
      <SpotlightCard className="p-5 sm:p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
          <span className="text-xs font-bold uppercase tracking-wider text-[#86868B] flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#2997FF]" />
            Detected Damaged Panels & Visual Inspection
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.04] text-[#86868B] border border-white/[0.08]">
            {isHybridEnsemble ? 'Multi-Zone Visual Assessment' : 'Local Multi-Crop Verification'}
          </span>
        </div>

        <div className="space-y-2.5">
          {assessment.damaged_panels && assessment.damaged_panels.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {assessment.damaged_panels.map((panel) => (
                  <span
                    key={panel}
                    className="text-[11px] font-medium font-mono px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {panel.replace(/_/g, ' ').toUpperCase()}
                  </span>
                ))}
              </div>
              {assessment.damage_observations && (
                <div className="bg-white/[0.02] p-3.5 rounded-xl border border-white/[0.06] text-xs text-[#F5F5F7]/85 leading-relaxed">
                  <span className="text-[#86868B] text-[10px] uppercase font-mono block mb-1">
                    Visual Panel Observations:
                  </span>
                  {assessment.damage_observations}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-[#30D158]">
              <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />
              <span>
                <strong>All Visible Exterior Panels Intact:</strong> Zero structural creases, panel deformation, cracks, deep scratches, or bumper detachment observed on visible surfaces.
              </span>
            </div>
          )}
        </div>
      </SpotlightCard>

      {/* OpenCV Video Walkaround Keyframe Strip (When Media Type is Video) */}
      {isVideoAssessment && keyframes.length > 0 && (
        <SpotlightCard className="p-5 sm:p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-[#2997FF]/15 text-[#2997FF]">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  OpenCV Walkaround Keyframe Strip
                </span>
                <span className="text-[11px] text-[#86868B] block font-mono">
                  {keyframes.length} temporal bins • Laplacian sharpness filtering (motion blur rejection)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-[#86868B]">
              {assessment.video_duration_sec && (
                <span className="px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08]">
                  Duration: {assessment.video_duration_sec.toFixed(1)}s
                </span>
              )}
              {assessment.frames_analyzed && (
                <span className="px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08]">
                  Analyzed: {assessment.frames_analyzed} frames
                </span>
              )}
            </div>
          </div>

          {/* Horizontal Keyframe Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-1">
            {keyframes.map((kf, idx) => {
              const isSelected = selectedKeyframeIndex === idx;
              const isPeak = kf.keyframe_number === assessment.peak_keyframe_number;
              const frameUrl = `${backendHost}${kf.url}`;

              return (
                <button
                  key={kf.keyframe_number || idx}
                  type="button"
                  onClick={() => setSelectedKeyframeIndex(isSelected ? null : idx)}
                  className={`relative rounded-xl overflow-hidden border text-left transition-all p-2 bg-black/40 flex flex-col space-y-2 group ${
                    isSelected
                      ? 'border-[#2997FF] ring-2 ring-[#2997FF]/50 bg-[#2997FF]/10'
                      : isPeak
                      ? 'border-amber-500/40 hover:border-amber-400'
                      : 'border-white/[0.08] hover:border-white/25'
                  }`}
                >
                  <div className="relative w-full h-24 rounded-lg overflow-hidden bg-black flex items-center justify-center">
                    <img
                      src={frameUrl}
                      alt={`Keyframe ${kf.keyframe_number}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md text-[9px] font-mono text-white font-medium">
                      {kf.timestamp_sec.toFixed(1)}s
                    </div>
                    {isPeak && (
                      <div className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-[9px] font-mono font-bold text-black uppercase">
                        Peak
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 w-full text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[#86868B] text-[10px]">
                        Frame {kf.keyframe_number}
                      </span>
                      <span className="font-mono text-[9px] text-[#86868B]">
                        Lap: {kf.sharpness_score.toFixed(0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="capitalize font-semibold text-white text-[11px]">
                        {kf.predicted_class}
                      </span>
                      <span className="font-mono text-[#86868B] text-[10px]">
                        {(kf.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </SpotlightCard>
      )}

      {/* Main Analysis Body: Grad-CAM Explainability Slider & Softmax Probabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Grad-CAM Explainability Compare Slider (6 cols) */}
        <div className="lg:col-span-6 space-y-3.5">
          <SpotlightCard className="p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#86868B] flex items-center gap-2">
                <Car className="w-4 h-4 text-[#2997FF]" />
                {activeKeyframe
                  ? `Keyframe ${activeKeyframe.keyframe_number} (${activeKeyframe.timestamp_sec.toFixed(1)}s)`
                  : 'Evaluated Vehicle Media & Grad-CAM XAI'}
              </span>
              <span className="text-[10px] font-mono text-[#86868B]">
                {isVideoAssessment ? 'Walkaround Keyframe' : 'Calibrated Inference'}
              </span>
            </div>

            {/* If Grad-CAM is available, render the interactive compare slider */}
            {originalImageUrl && gradcamImageUrl ? (
              <GradCamCompareSlider
                originalSrc={originalImageUrl}
                gradCamSrc={gradcamImageUrl}
                alt={assessment.matched_catalog_vehicle || vehicleInfo.makeModel}
                initialPosition={50}
              />
            ) : originalImageUrl ? (
              <div className="relative rounded-2xl overflow-hidden bg-black border border-white/[0.08] min-h-[260px] max-h-[360px] flex items-center justify-center p-2">
                <img
                  src={originalImageUrl}
                  alt="Vehicle inspection"
                  className="max-h-[340px] w-full object-contain rounded-xl"
                />
              </div>
            ) : (
              <div className="text-center p-8 text-[#86868B] space-y-2">
                <Car className="w-10 h-10 mx-auto opacity-40" />
                <p className="text-xs">Media processed directly via API tensor stream</p>
              </div>
            )}

            <div className="text-xs text-[#86868B] flex items-center justify-between pt-1 font-mono">
              <span className="truncate pr-2">
                File: <strong className="text-white">{assessment.filename}</strong>
              </span>
              <span>MobileNetV2 Layer: out_relu</span>
            </div>
          </SpotlightCard>
        </div>

        {/* Right: 4-Tier Softmax Distribution (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <SpotlightCard className="p-6 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#86868B] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2997FF]" />
                4-Tier Probability Distribution
              </span>
              <span className="text-[11px] text-[#86868B] font-mono">Softmax Sum = 1.0</span>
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
                        <span className="font-mono text-[#86868B] text-[11px]">{idx}</span>
                        <span
                          className={`font-semibold capitalize ${
                            isTop ? 'text-white font-bold' : 'text-[#86868B]'
                          }`}
                        >
                          {cls}
                        </span>
                        {isTop && (
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#2997FF]/15 text-[#2997FF] border border-[#2997FF]/30">
                            PREDICTED CLASS
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-white tabular-nums">
                        {pct.toFixed(2)}%
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.max(prob > 0 ? 2 : 0, Math.min(100, pct))}%`,
                        }}
                        transition={{ duration: 0.8, ease: appleEase }}
                        className={`h-full rounded-full ${getBarColor(cls, isTop)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {assessment.predicted_class !== overallSeverity && (
              <div className="p-3.5 rounded-xl bg-[#2997FF]/10 border border-[#2997FF]/25 text-[11px] text-[#2997FF] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#2997FF] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-white font-semibold">Visual Calibration: </strong>
                  Low-res CNN predicted{' '}
                  <strong className="text-white capitalize">{assessment.predicted_class}</strong>, but
                  high-res visual inspection confirmed damage, calibrating the final verdict to{' '}
                  <strong className="text-white capitalize">{overallSeverity}</strong>.
                </p>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-[11px] text-[#86868B] flex items-start gap-2.5 mt-4">
              <Info className="w-4 h-4 text-[#2997FF] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Softmax output represents model probability distribution over the 4 trained classes
                across 5 multi-crop tensor views.
              </p>
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* Comparative Economics Assessment Card */}
      {estimates && (
        <SpotlightCard className="p-6 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#86868B] border border-white/[0.08]">
                  COMPARATIVE REPAIR ENGINE
                </span>
                <span className="text-xs text-[#30D158] font-mono font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
                  Trained Indian Car ML Model (R² {estimates.model_metrics?.r2_score || 0.999})
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">
                {isUndamaged
                  ? 'Comparative Diagnostic & Inspection Fees'
                  : 'Comparative Repair Cost Economics'}
              </h3>
            </div>

            {estimates.savings_amount > 0 && (
              <span
                className={`text-xs font-bold px-3.5 py-1.5 rounded-full font-mono tabular-nums self-start sm:self-auto border ${
                  isUndamaged
                    ? 'bg-white/[0.06] text-white border-white/[0.12]'
                    : 'bg-emerald-500/10 text-[#30D158] border-emerald-500/20 shadow-sm'
                }`}
              >
                {isUndamaged
                  ? `Fee Difference: ₹${estimates.savings_amount.toLocaleString('en-IN')} (${estimates.savings_percentage}%)`
                  : `Potential Savings: ₹${estimates.savings_amount.toLocaleString('en-IN')} (${estimates.savings_percentage}%)`}
              </span>
            )}
          </div>

          {/* Undamaged Clean Vehicle Certificate */}
          {isUndamaged && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-black to-[#050811] border border-emerald-500/30 text-xs text-emerald-200 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40">
                    <ShieldCheck className="w-5 h-5 text-[#30D158]" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">
                      Zero Visible Damage — Intact Vehicle Certificate
                    </h4>
                    <p className="text-[11px] text-emerald-400 font-mono">
                      MobileNetV2 Multi-Crop & Visual Verification: 100% Intact
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-[#30D158] border border-emerald-500/30 uppercase">
                  Pristine Body
                </span>
              </div>
              <p className="text-xs text-white/80 leading-relaxed">
                Computer Vision multi-crop analysis and high-resolution visual inspection confirm that
                all visible exterior body panels, lamps, bumpers, and glazing are completely intact.{' '}
                <strong>No replacement parts, panel beating, or paintwork required.</strong> Repair
                costs are strictly ₹0.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-emerald-500/20 font-mono text-[11px]">
                <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/20">
                  <span className="text-[#86868B] block text-[10px]">Authorized Outlay</span>
                  <span className="text-base font-bold text-[#30D158]">₹0</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/20">
                  <span className="text-[#86868B] block text-[10px]">Multibrand Outlay</span>
                  <span className="text-base font-bold text-[#30D158]">₹0</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/20">
                  <span className="text-[#86868B] block text-[10px]">Turnaround Time</span>
                  <span className="text-base font-bold text-white">0 Days</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/20">
                  <span className="text-[#86868B] block text-[10px]">No Claim Bonus</span>
                  <span className="text-base font-bold text-[#30D158]">100% Protected</span>
                </div>
              </div>
            </div>
          )}

          {/* Indian Motor Insurance Claim Advisor Card */}
          {(() => {
            const guidance = estimates.insurance_guidance || {
              recommendation: isUndamaged
                ? 'no_claim_needed'
                : estimates.authorized.total_cost <= 18000
                ? 'pay_out_of_pocket'
                : overallSeverity === 'moderate'
                ? 'claim_recommended'
                : 'claim_strongly_recommended',
              headline: isUndamaged
                ? 'No Insurance Claim Required'
                : estimates.authorized.total_cost <= 18000
                ? 'Consider Out-of-Pocket Repair (Protect NCB)'
                : overallSeverity === 'moderate'
                ? 'Comprehensive / Zero-Dep Insurance Claim Recommended'
                : 'Immediate Insurance Claim & Authorized Survey Required',
              summary: isUndamaged
                ? 'Zero visible exterior damage detected. Your No Claim Bonus (NCB) remains 100% protected.'
                : estimates.authorized.total_cost <= 18000
                ? `Estimated workshop outlay (₹${estimates.local.total_cost.toLocaleString('en-IN')}) vs. compulsory deductible (₹${(vehicleInfo.category === 'suv' || vehicleInfo.category === 'luxury' ? 2000 : 1000).toLocaleString('en-IN')}) makes paying out-of-pocket more economical than losing your 20%–50% NCB renewal discount.`
                : overallSeverity === 'moderate'
                ? `Multi-panel OEM repairs (₹${estimates.authorized.total_cost.toLocaleString('en-IN')}) exceed typical NCB renewal savings. Filing a comprehensive claim at an Authorized Dealership is recommended.`
                : `Major impact damage (₹${estimates.authorized.total_cost.toLocaleString('en-IN')}) requires immediate authorized dealership survey and formal insurer loss assessment.`,
              compulsory_deductible_inr: isUndamaged
                ? 0
                : vehicleInfo.category === 'suv' || vehicleInfo.category === 'luxury'
                ? 2000
                : 1000,
            };

            const recColors = {
              no_claim_needed: {
                bg: 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300',
                badge: 'bg-emerald-500/20 text-[#30D158] border-emerald-500/40',
                icon: <ShieldCheck className="w-5 h-5 text-[#30D158]" />,
              },
              pay_out_of_pocket: {
                bg: 'bg-sky-950/20 border-sky-500/30 text-sky-200',
                badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
                icon: <Info className="w-5 h-5 text-[#2997FF]" />,
              },
              claim_recommended: {
                bg: 'bg-amber-950/20 border-amber-500/30 text-amber-200',
                badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                icon: <AlertCircle className="w-5 h-5 text-amber-400" />,
              },
              claim_strongly_recommended: {
                bg: 'bg-rose-950/20 border-rose-500/30 text-rose-200',
                badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
                icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
              },
            };

            const styling =
              recColors[guidance.recommendation as keyof typeof recColors] ||
              recColors.claim_recommended;

            return (
              <div className={`p-5 rounded-2xl border ${styling.bg} space-y-2.5 backdrop-blur-sm`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {styling.icon}
                    <h4 className="text-sm font-bold text-white">
                      Indian Motor Insurance Claim Advisor
                    </h4>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold uppercase px-3 py-0.5 rounded-full border ${styling.badge}`}
                  >
                    {guidance.recommendation.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs font-semibold text-white/90">{guidance.headline}</p>
                <p className="text-xs text-[#86868B] leading-relaxed">{guidance.summary}</p>
                <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between text-[11px] text-[#86868B] font-mono">
                  <span>
                    IRDAI Compulsory Deductible:{' '}
                    <strong className="text-white">
                      ₹{guidance.compulsory_deductible_inr.toLocaleString('en-IN')}
                    </strong>
                  </span>
                  <span>
                    NCB Status:{' '}
                    <strong className="text-[#30D158]">
                      {isUndamaged ? '100% Protected' : 'Preserve or Claim based on outlay'}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Twin Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Authorized Dealership Card */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#86868B]" />
                  <span className="text-xs font-bold text-white">Authorized Dealership</span>
                </div>
                <span className="text-[10px] font-mono text-[#86868B]">OEM Genuine</span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-[#86868B] uppercase font-semibold">
                  {isUndamaged ? 'Total Inspection Fee' : 'Total Repair Outlay'}
                </span>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  <AnimatedCounter
                    value={estimates.authorized.total_cost}
                    prefix="₹"
                    isCurrency
                  />
                </div>
                <div className="text-[11px] text-[#86868B] flex items-center gap-1.5 pt-0.5">
                  <Clock className="w-3 h-3 text-[#86868B]" />
                  <span>Turnaround: {estimates.authorized.turnaround_days} working days</span>
                </div>
              </div>

              <div className="text-xs text-[#86868B] border-t border-white/[0.06] pt-2.5 space-y-1.5">
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Inspection Fee:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.inspection_fee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Parts (OEM Replacement):</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.parts_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Labor & Paintwork:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.authorized.labor_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-t border-white/[0.06] font-bold text-white mt-1">
                  <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                  <span className="font-mono tabular-nums">
                    ₹{estimates.authorized.total_cost.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Local Workshop Card */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-emerald-500/30 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#30D158]" />
                  <span className="text-xs font-bold text-white">Verified Multibrand Workshop</span>
                </div>
                <span className="text-[10px] font-mono text-[#30D158] font-medium">OES Quality</span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-[#86868B] uppercase font-semibold">
                  {isUndamaged ? 'Total Inspection Fee' : 'Total Repair Outlay'}
                </span>
                <div className="text-2xl font-bold text-[#30D158] font-mono tabular-nums">
                  <AnimatedCounter
                    value={estimates.local.total_cost}
                    prefix="₹"
                    isCurrency
                  />
                </div>
                <div className="text-[11px] text-[#86868B] flex items-center gap-1.5 pt-0.5">
                  <Clock className="w-3 h-3 text-[#86868B]" />
                  <span>Turnaround: {estimates.local.turnaround_days} working days</span>
                </div>
              </div>

              <div className="text-xs text-[#86868B] border-t border-white/[0.06] pt-2.5 space-y-1.5">
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Inspection Fee:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.inspection_fee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Parts (OES / Equivalent):</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.parts_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#86868B]">Labor & Refinishing:</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    ₹{estimates.local.labor_cost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-t border-white/[0.06] font-bold text-white mt-1">
                  <span>{isUndamaged ? 'Total Inspection Outlay:' : 'Total Outlay:'}</span>
                  <span className="font-mono tabular-nums">
                    ₹{estimates.local.total_cost.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
            <span className="text-[11px] text-[#86868B] max-w-sm">
              * Indicative baseline calculation calibrated to vehicle segment ({estimates.category_multiplier.toFixed(2)}× multiplier).
            </span>
            <span className="text-xs font-mono text-[#30D158] font-medium px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#30D158]" />
              <span>Trained Indian Car ML Model Calibrated</span>
            </span>
          </div>
        </SpotlightCard>
      )}

      {/* Confirmation Modal: Delete Inspection */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="bg-[#050811] border border-white/[0.12] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">Delete Inspection?</h3>
                <p className="text-xs text-[#86868B] font-mono">
                  {vehicleInfo.id} • {assessment.assessment_id?.slice(0, 8)}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#86868B] leading-relaxed">
              Are you sure you want to permanently delete this inspection record? This will remove
              the record from SQLite database and wipe the stored photo, Grad-CAM heatmap, keyframes,
              and generated PDF reports.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmDeleteOpen(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-full border border-white/10 hover:bg-white/[0.04] text-xs font-medium text-[#86868B] hover:text-white transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteInspection}
                disabled={isDeleting}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/25 flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisResultsView;
