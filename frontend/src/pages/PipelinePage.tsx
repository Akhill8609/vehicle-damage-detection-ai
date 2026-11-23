import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  Camera,
  Copy,
  Check,
} from 'lucide-react';
import {
  SpotlightCard,
  FadeUpSection,
  RevealText,
  appleEase,
} from '../components/motion';

interface PipelineStageInfo {
  number: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  specs: { label: string; value: string }[];
  steps: string[];
}

const STAGES: PipelineStageInfo[] = [
  {
    number: '00',
    badge: 'Stage 0 • Media Ingestion & Preprocessing',
    title: 'Multi-Modal Ingestion & OpenCV Laplacian Sharpness Filter',
    subtitle: 'High-res image arrays, browser WebRTC camera, and walkaround video parsing.',
    description:
      'Accepts raw vehicle media up to 50 MB (JPEG, PNG, WebP, MP4, MOV). For walkaround video inspections, OpenCV extracts 4–6 temporal keyframe bins and applies Laplacian variance thresholding (threshold ≥ 60.0) to filter out camera motion blur and isolate crisp vehicle body angles.',
    specs: [
      { label: 'Accepted Media', value: 'JPEG, PNG, WebP, MP4, MOV, WebM' },
      { label: 'Max File Size', value: '50 MB (Multipart/form-data)' },
      { label: 'Blur Filter', value: 'OpenCV Laplacian Variance (≥ 60.0)' },
      { label: 'Temporal Slicing', value: '4 to 6 Evenly Distributed Keyframe Bins' },
    ],
    steps: [
      'Multipart stream ingestion via FastAPI StreamingResponse and temporary disk buffer',
      'Laplacian kernel convolution computing spatial second derivatives for sharpness scoring',
      'Rejection of transitional motion-blurred frames in video walkarounds',
      'Preparation of normalized float32 tensor arrays for downstream neural inference',
    ],
  },
  {
    number: '01',
    badge: 'Stage 1 • Dual-Engine Gating & Identification',
    title: 'Gemini VLM Identification & HTTP 422 Non-Vehicle Gate',
    subtitle: 'Autonomous vehicle verification, registration plate OCR, and body segment tagging.',
    description:
      'Evaluates whether the upload is an authentic motor vehicle. Runs primary Google AI Studio gemini-3.5-flash-lite with automated failover (gemini-3.6-flash -> gemini-3.8-flash -> local ImageNet-1K gate). Extracts Indian make, model, year, fuel type, body segment, and license plate number, while rejecting non-vehicle uploads with an instantaneous HTTP 422 Shield.',
    specs: [
      { label: 'Primary VLM', value: 'gemini-3.5-flash-lite (12.0s timeout)' },
      { label: 'Backup Failover', value: 'gemini-3.6-flash, gemini-3.8-flash' },
      { label: 'Offline Fallback', value: 'Local MobileNetV2 ImageNet-1K Gate' },
      { label: 'Shield Invariant', value: 'HTTP 422 rejection before any DB write' },
    ],
    steps: [
      'Dual-engine subject verification with strict allowlist of 37 motor vehicle categories',
      'Optical Character Recognition (OCR) extracting Indian registration marks (e.g. KA-01-MJ-8821)',
      'Catalog lookup matching vehicle against 181+ active Indian car profiles',
      'High-resolution visual damage observation logging (bonnet creases, lamp fractures, bumper tears)',
    ],
  },
  {
    number: '02',
    badge: 'Stage 2 • Deep Learning Severity & Explainability',
    title: 'MobileNetV2 Hierarchical Severity & tf.GradientTape Grad-CAM',
    subtitle: 'Multi-crop 224×224 inference with gradient-weighted class activation mapping.',
    description:
      'Bilinear normalization crops the image into 5 strategic views (center + 4 corners) fed into fine-tuned MobileNetV2. Generates a 4-tier softmax distribution (Undamaged, Minor, Moderate, Severe). Simultaneously, tf.GradientTape backpropagates output gradients to the final convolutional layer (out_relu 7×7×1280) to produce an OpenCV JET colormap heatmap pinpointing exact damaged pixels.',
    specs: [
      { label: 'Architecture', value: 'MobileNetV2 (Transfer Learning, 224×224 RGB)' },
      { label: 'Convolution Layer', value: 'out_relu (7×7×1280 feature tensor)' },
      { label: 'Multi-Crop Batch', value: '5 Views (Center + 4 Quadrant Crops)' },
      { label: 'Held-Out Benchmark', value: '71.84% Accuracy on 419 Test Samples' },
    ],
    steps: [
      'Internal [-1.0, 1.0] tensor rescaling and bilinearly interpolated 224×224 cropping',
      'Hierarchical damage mass verification resolving edge-case surface scratches (P(damage) ≥ 0.50)',
      'tf.GradientTape spatial gradient backpropagation producing weighted activation maps',
      'OpenCV cv2.applyColorMap(cv2.COLORMAP_JET) overlay saved to storage/temp_frames/',
    ],
  },
  {
    number: '03',
    badge: 'Stage 3 • Repair Economics & Reporting',
    title: '181-Car Indian Cost ML, IRDAI Claim Advisor & PDF Engine',
    subtitle: 'Calibrated Gradient Boosting regression, strict ₹0 intact guarantee, and ReportLab PDF.',
    description:
      'A trained MultiOutput RandomForest Regressor evaluated on 181+ Indian vehicles predicts itemized parts, labor, and turnaround days for Authorized OEM Dealerships vs. Verified Multibrand Workshops. Enforces a strict ₹0 Intact Invariant on undamaged cars, computes IRDAI compulsory deductible vs NCB trade-offs, and compiles official PDF inspection certificates.',
    specs: [
      { label: 'Cost ML Model', value: 'RandomForestRegressor (MultiOutput, 100 Trees)' },
      { label: 'Catalog Breadth', value: '181+ Indian Vehicles (Alto ₹4.2L to GLS ₹1.4 Cr)' },
      { label: 'Empirical Metrics', value: 'R² 0.9992, MAE ₹1,403.9 across test folds' },
      { label: 'Report Engine', value: 'Python ReportLab with cryptographic timestamp' },
    ],
    steps: [
      'Feature extraction: vehicle ex-showroom price, segment multiplier, severity tier, damaged panels',
      'Dual prediction: Authorized Dealership vs. Verified Multibrand Workshop itemized quotes',
      'Deterministic IRDAI actuarial advisor balancing compulsory deductible vs. 20%–50% NCB savings',
      'Dynamic ReportLab PDF generation embedding inspection photo, Grad-CAM heatmap, and repair quotes',
    ],
  },
];

const SAMPLE_PAYLOADS = {
  damaged: {
    assessment_id: "asm_9f82c4e1_77a2",
    timestamp: "2026-11-23T10:14:00Z",
    media_type: "image",
    filename: "gls_front_impact.jpg",
    vehicle_identifier: "MH-01-EQ-9900",
    matched_catalog_vehicle: "Mercedes-Benz GLS 450 (2024)",
    detected_segment: "luxury",
    overall_severity: "moderate",
    predicted_class: "moderate",
    confidence: 0.8842,
    class_probabilities: {
      undamaged: 0.0211,
      minor: 0.0614,
      moderate: 0.8842,
      severe: 0.0333
    },
    inference_time_ms: 54.2,
    decision_source: "hybrid_cnn_vlm_ensemble",
    damaged_panels: ["front_bumper", "headlamp_assembly", "radiator_grille"],
    damage_observations: "Front bumper detachment with cracked right LED projector headlamp housing and displaced chrome grille slats.",
    gradcam_url: "/api/v1/assessments/asm_9f82c4e1_77a2/gradcam",
    estimates: {
      severity: "moderate",
      brand_tier: "flagship_luxury",
      ex_showroom_lakhs: 138.0,
      authorized: {
        inspection_fee: 12000,
        parts_cost: 720000,
        labor_cost: 380000,
        total_cost: 1112000,
        turnaround_days: 12
      },
      local: {
        inspection_fee: 3500,
        parts_cost: 410000,
        labor_cost: 210000,
        total_cost: 623500,
        turnaround_days: 7
      },
      savings_amount: 488500,
      savings_percentage: 43.9,
      insurance_guidance: {
        recommendation: "claim_strongly_recommended",
        headline: "Comprehensive / Zero-Dep Claim Strongly Recommended",
        summary: "Authorized repair outlay (₹11,12,000) heavily exceeds compulsory deductible (₹2,000) and NCB renewal savings.",
        compulsory_deductible_inr: 2000
      }
    }
  },
  intact: {
    assessment_id: "asm_3b1189ac_2190",
    timestamp: "2026-11-23T10:12:00Z",
    media_type: "image",
    filename: "creta_pristine_white.jpg",
    vehicle_identifier: "KA-01-MJ-8821",
    matched_catalog_vehicle: "Hyundai Creta SX (2023)",
    detected_segment: "suv",
    overall_severity: "undamaged",
    predicted_class: "undamaged",
    confidence: 0.9412,
    class_probabilities: {
      undamaged: 0.9412,
      minor: 0.0315,
      moderate: 0.0182,
      severe: 0.0091
    },
    inference_time_ms: 48.7,
    decision_source: "local_mobilenetv2_multicrop",
    damaged_panels: [],
    damage_observations: "All exterior body panels, paintwork, lamps, and glazing are completely intact with factory alignment.",
    estimates: {
      severity: "undamaged",
      brand_tier: "mass_market_suv",
      ex_showroom_lakhs: 14.8,
      authorized: {
        inspection_fee: 0,
        parts_cost: 0,
        labor_cost: 0,
        total_cost: 0,
        turnaround_days: 0
      },
      local: {
        inspection_fee: 0,
        parts_cost: 0,
        labor_cost: 0,
        total_cost: 0,
        turnaround_days: 0
      },
      savings_amount: 0,
      savings_percentage: 0.0,
      insurance_guidance: {
        recommendation: "no_claim_needed",
        headline: "No Insurance Claim Required",
        summary: "Zero visible exterior damage detected. Your No Claim Bonus (NCB) remains 100% protected.",
        compulsory_deductible_inr: 0
      }
    }
  }
};

export const PipelinePage: React.FC = () => {
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [jsonSampleKey, setJsonSampleKey] = useState<'damaged' | 'intact'>('damaged');
  const [copied, setCopied] = useState(false);

  const activeStage = STAGES[activeStageIndex];
  const activePayload = SAMPLE_PAYLOADS[jsonSampleKey];

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(activePayload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] font-sans selection:bg-[#2997FF] selection:text-white">
      {/* ─── Hero Header ─── */}
      <section className="relative pt-16 pb-20 overflow-hidden bg-radial-gradient from-black via-[#050811] to-black border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-6 text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: appleEase }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-xl"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#2997FF]" />
            <span className="text-xs font-medium text-white/90 font-mono">
              End-to-End Pipeline Specification
            </span>
          </motion.div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
            <RevealText>A 3-Stage Hybrid Engine.</RevealText>
            <br />
            <RevealText
              delay={0.15}
              className="bg-gradient-to-r from-[#2997FF] via-[#5AC8FA] to-white bg-clip-text text-transparent"
            >
              Engineered for Surgical Precision.
            </RevealText>
          </h1>

          <p className="max-w-2xl mx-auto text-base text-[#86868B] leading-relaxed">
            From raw photographic or walkaround video ingestion to neural gradient heatmaps and
            calibrated Indian repair forecasting. Explore each stage of our hybrid CV architecture.
          </p>

          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/inspect"
              className="px-6 py-3 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-xs shadow-[0_0_20px_rgba(41,151,255,0.4)] flex items-center gap-2 transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>Test Live in New Inspection</span>
            </Link>
            <Link
              to="/architecture"
              className="px-5 py-3 rounded-full border border-white/10 hover:bg-white/[0.04] text-[#86868B] hover:text-white text-xs font-medium transition-all"
            >
              <span>View System Blueprint</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Interactive Stage Stepper & Storyboard ─── */}
      <section className="py-20 max-w-7xl mx-auto px-6 space-y-12">
        {/* Stepper Navigation Pills */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {STAGES.map((stg, idx) => (
            <button
              key={stg.number}
              type="button"
              onClick={() => setActiveStageIndex(idx)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full text-xs font-semibold transition-all select-none ${
                activeStageIndex === idx
                  ? 'bg-[#2997FF] text-white shadow-[0_0_20px_rgba(41,151,255,0.4)]'
                  : 'bg-white/[0.03] text-[#86868B] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <span className="font-mono text-[11px] opacity-80">{stg.number}</span>
              <span>{stg.badge.split('•')[1]?.trim() || stg.badge}</span>
            </button>
          ))}
        </div>

        {/* Active Stage Detailed Breakdown */}
        <SpotlightCard className="p-8 sm:p-10 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage.number}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: appleEase }}
              className="space-y-8"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase font-semibold text-[#2997FF] tracking-wider block">
                  {activeStage.badge}
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {activeStage.title}
                </h2>
                <p className="text-sm sm:text-base text-[#86868B] font-medium leading-relaxed">
                  {activeStage.subtitle}
                </p>
                <p className="text-sm text-[#86868B] max-w-4xl leading-relaxed pt-1">
                  {activeStage.description}
                </p>
              </div>

              {/* Technical Specifications Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                {activeStage.specs.map((sp, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1"
                  >
                    <span className="text-[10px] uppercase font-mono text-[#86868B] block">
                      {sp.label}
                    </span>
                    <span className="text-xs font-semibold text-white font-mono block">
                      {sp.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Systematic Execution Steps */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-mono font-semibold uppercase text-white tracking-wider block">
                  Systematic Execution Flow
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeStage.steps.map((stepText, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-3 text-xs"
                    >
                      <div className="w-5 h-5 rounded-full bg-[#2997FF]/15 text-[#2997FF] border border-[#2997FF]/30 flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <span className="text-white/80 leading-relaxed">{stepText}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </SpotlightCard>
      </section>

      {/* ─── Interactive Sample JSON Inspector ─── */}
      <section className="py-20 bg-[#050811] border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <FadeUpSection className="text-center space-y-3">
            <span className="text-xs font-mono font-medium text-[#2997FF] tracking-widest uppercase">
              REST Contract Audit
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Live Schema & Response Inspector
            </h2>
            <p className="max-w-2xl mx-auto text-xs sm:text-sm text-[#86868B]">
              Inspect the exact JSON response returned by POST /api/v1/assessments/upload-image and upload-video.
            </p>
          </FadeUpSection>

          <SpotlightCard className="p-6 bg-black/90 backdrop-blur-2xl border border-white/[0.08] space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              {/* Sample Toggle Pills */}
              <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setJsonSampleKey('damaged')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    jsonSampleKey === 'damaged'
                      ? 'bg-[#2997FF] text-white shadow-sm'
                      : 'text-[#86868B] hover:text-white'
                  }`}
                >
                  Damaged Luxury (Mercedes GLS)
                </button>
                <button
                  type="button"
                  onClick={() => setJsonSampleKey('intact')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    jsonSampleKey === 'intact'
                      ? 'bg-[#30D158] text-black shadow-sm'
                      : 'text-[#86868B] hover:text-white'
                  }`}
                >
                  Pristine Intact (₹0 Invariant)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#86868B]">
                  HTTP 200 OK • Application/JSON
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="px-3 py-1 rounded-full border border-white/10 hover:bg-white/[0.06] text-xs font-mono text-white flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
            </div>

            {/* Code Block Container */}
            <div className="relative rounded-2xl bg-[#050811] border border-white/[0.06] p-4 max-h-[460px] overflow-auto text-xs font-mono text-[#F5F5F7]">
              <pre className="text-[11px] text-[#5AC8FA] leading-relaxed">
                {JSON.stringify(activePayload, null, 2)}
              </pre>
            </div>
          </SpotlightCard>
        </div>
      </section>
    </div>
  );
};

export default PipelinePage;
