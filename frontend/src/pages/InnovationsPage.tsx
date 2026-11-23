import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Layers,
  SlidersHorizontal,
  Video,
  Car,
  CheckCircle2,
  ShieldCheck,
  Camera,
  Sparkles,
  Check,
} from 'lucide-react';
import {
  SpotlightCard,
  RevealText,
  appleEase,
} from '../components/motion';

interface InnovationItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  accentBg: string;
  technicalPill: string;
  metrics: { label: string; value: string }[];
  bulletPoints: string[];
}

const INNOVATIONS: InnovationItem[] = [
  {
    id: 'hybrid-ensemble',
    number: '01',
    title: 'Hybrid CNN + High-Resolution VLM Ensemble',
    tagline: 'Eliminates low-res 224×224 false-undamaged errors while preserving auditable local softmax certainty.',
    description:
      'Standard MobileNetV2 downsamples input images to 224×224 RGB tensors, which can blur subtle paint scratches or localize crumples on light-colored paints. Our hybrid ensemble combines local MobileNetV2 transfer learning with Google Gemini VLM high-res visual damage verification, maintaining raw auditable softmax probabilities while resolving edge-case visual discrepancies.',
    icon: Sparkles,
    iconColor: 'text-[#2997FF]',
    accentBg: 'bg-[#2997FF]/15 border-[#2997FF]/30',
    technicalPill: 'P(damage) ≥ 0.50 Hierarchical Override',
    metrics: [
      { label: 'CNN Resolution', value: '224×224 RGB' },
      { label: 'Ensemble Mode', value: 'Bilinear + High-Res VLM' },
      { label: 'Held-Out Test Acc', value: '71.84% (419 Samples)' },
    ],
    bulletPoints: [
      'Multi-crop tensor evaluation (center + 4 quadrant crops) ensuring spatial coverage',
      'Protects against crumpled hoods and dented bumpers being mistakenly classified as undamaged',
      'Logs decision_source: hybrid_cnn_vlm_ensemble in SQLite audit records',
    ],
  },
  {
    id: 'gradcam-xai',
    number: '02',
    title: 'Real tf.GradientTape Grad-CAM Explainability',
    tagline: 'Pixel-level neural network explainability via spatial gradient class activation maps.',
    description:
      'Rather than presenting opaque black-box AI predictions, our pipeline taps directly into MobileNetV2’s final convolutional layer (out_relu 7×7×1280). Using TensorFlow tf.GradientTape, it computes the exact gradients of the predicted class with respect to feature activation maps, generating an OpenCV JET colormap heatmap viewable via our interactive curtain comparison slider.',
    icon: SlidersHorizontal,
    iconColor: 'text-amber-400',
    accentBg: 'bg-amber-500/15 border-amber-500/30',
    technicalPill: 'tf.GradientTape on out_relu (7×7×1280)',
    metrics: [
      { label: 'Feature Layer', value: 'out_relu (1280 channels)' },
      { label: 'Colormap', value: 'OpenCV cv2.COLORMAP_JET' },
      { label: 'Interactive Slider', value: 'Curtain 0%–100% Compare' },
    ],
    bulletPoints: [
      'Mathematically pinpoints the specific body panels driving the severity classification',
      'Embedded directly into the ReportLab PDF inspection report for court and insurer auditability',
      'Zero synthetic overlays — 100% computed from neural layer activations',
    ],
  },
  {
    id: 'walkaround-video',
    number: '03',
    title: 'OpenCV Walkaround Video Inspection Pipeline',
    tagline: 'Laplacian variance sharpness filtering and worst-case multi-angle aggregation.',
    description:
      'Walkaround vehicle video captures all angles of an automobile. Our OpenCV pipeline slices the video into 4–6 temporal bins, computes the Laplacian variance (cv2.Laplacian) for each candidate frame to reject camera motion blur (threshold ≥ 60.0), evaluates MobileNetV2 across all extracted keyframes, and aggregates worst-case damage into a unified inspection report.',
    icon: Video,
    iconColor: 'text-purple-400',
    accentBg: 'bg-purple-500/15 border-purple-500/30',
    technicalPill: 'OpenCV Laplacian Variance ≥ 60.0',
    metrics: [
      { label: 'Keyframe Bins', value: '4 to 6 Temporal Frames' },
      { label: 'Sharpness Metric', value: 'Var(Laplacian(Frame))' },
      { label: 'Aggregation Rule', value: 'Peak Severity Overwrite' },
    ],
    bulletPoints: [
      'Automatic rejection of motion-blurred frames when technician moves around the car',
      'Interactive keyframe strip in the UI with frame numbers, timestamps, and sharpness scores',
      'Keyframe ribbon embedded directly into official ReportLab PDF exports',
    ],
  },
  {
    id: 'catalog-pricing',
    number: '04',
    title: '181+ Indian Car Catalog & Luxury Pricing Calibration',
    tagline: 'Realistic Indian market pricing from Maruti Alto to ₹1.4 Cr+ Mercedes-Benz GLS.',
    description:
      'Generic AI models often default to generic flat quotes. We built a comprehensive catalog of 181+ Indian vehicles (from entry hatchbacks at ₹4.2 Lakh to flagship SUVs at ₹1.4 Crore) and trained a MultiOutput RandomForest ML model (R² 0.9992). Eliminates brand mismatching (e.g. Honda Civic matching to Amaze) and prices flagship luxury repairs accurately in the ₹6L–₹15L+ range for severe damage.',
    icon: Car,
    iconColor: 'text-emerald-400',
    accentBg: 'bg-emerald-500/15 border-emerald-500/30',
    technicalPill: 'RandomForestRegressor (100 Trees, R² 0.9992)',
    metrics: [
      { label: 'Catalog Vehicles', value: '181+ Active / 196 Total' },
      { label: 'Price Range', value: '₹4.2L (Alto) – ₹1.4Cr+ (GLS)' },
      { label: 'Model Metrics', value: 'R² 0.9992 • MAE ₹1,403.9' },
    ],
    bulletPoints: [
      'Contrasts Authorized OEM Dealerships against Verified Multibrand Workshops',
      'Empirical parts and labor multipliers across Hatchback, Sedan, SUV, and Luxury segments',
      'MultiOutput regression simultaneously predicting parts, labor, and turnaround days',
    ],
  },
  {
    id: 'zero-intact',
    number: '05',
    title: 'Strict ₹0 Intact Invariant Guarantee',
    tagline: 'Hard mathematical assurance of zero parts and zero labor on undamaged cars.',
    description:
      'Consumer trust requires that an undamaged car never incurs false repair costs. Our backend cost engine enforces a hard architectural invariant: when severity is undamaged, inspection fees, parts costs, labor costs, and turnaround days evaluate strictly to ₹0. Accompanied by an official Emerald Intact Vehicle Certificate confirming 100% No Claim Bonus protection.',
    icon: CheckCircle2,
    iconColor: 'text-[#30D158]',
    accentBg: 'bg-emerald-500/15 border-emerald-500/30',
    technicalPill: 'Zero Visible Damage Invariant',
    metrics: [
      { label: 'Undamaged Parts', value: '₹0.00' },
      { label: 'Undamaged Labor', value: '₹0.00' },
      { label: 'NCB Protection', value: '100% Intact' },
    ],
    bulletPoints: [
      'Eliminates predatory diagnostic fees and fraudulent estimate padding',
      'Clean Intact Certificate generated in the UI and official ReportLab PDF',
      'Protected under automated test suite assertions verifying zero cost',
    ],
  },
  {
    id: 'insurance-advisor',
    number: '06',
    title: 'Indian Motor Insurance (IRDAI) Claim Advisor',
    tagline: 'Deterministic actuarial guidance balancing repair outlay against compulsory deductibles and NCB.',
    description:
      'Vehicle owners frequently make uneconomical insurance claims that erase their accrued 20%–50% No Claim Bonus (NCB). Our deterministic advisor contrasts the Multibrand Workshop repair outlay against the Indian compulsory deductible (₹1,000 for hatchbacks/sedans, ₹2,000 for SUVs/luxury) and cumulative NCB renewal savings, advising whether to claim or pay out-of-pocket.',
    icon: ShieldCheck,
    iconColor: 'text-sky-400',
    accentBg: 'bg-sky-500/15 border-sky-500/30',
    technicalPill: 'IRDAI Actuarial Rules Engine',
    metrics: [
      { label: 'Hatch/Sedan Deductible', value: '₹1,000 (Compulsory)' },
      { label: 'SUV/Luxury Deductible', value: '₹2,000 (Compulsory)' },
      { label: 'NCB Protection Range', value: '20% to 50% Premium' },
    ],
    bulletPoints: [
      'Advises paying out-of-pocket on minor scrapes under ₹15,000 to save NCB discounts',
      'Recommends comprehensive / zero-dep claims when authorized repairs exceed threshold',
      'Clear transparent actuarial explanations embedded in UI and PDF certificates',
    ],
  },
  {
    id: 'failover-resilience',
    number: '07',
    title: 'Live Camera Capture & Offline Failover Resilience',
    tagline: 'Browser WebRTC capture, automated remote failover, and local ImageNet-1K gate.',
    description:
      'Built for zero downtime. In the browser, technicians can capture live photographs via the device camera with a real-time reticle. On the backend, Google Gemini API requests fail over across models (3.5-flash-lite -> 3.6-flash -> 3.8-flash) and fall back to local MobileNetV2 ImageNet-1K pre-classification with an HTTP 422 Non-Vehicle rejection shield.',
    icon: Camera,
    iconColor: 'text-rose-400',
    accentBg: 'bg-rose-500/15 border-rose-500/30',
    technicalPill: 'WebRTC + Local ImageNet Gate Fallback',
    metrics: [
      { label: 'Camera Stream', value: 'Browser getUserMedia API' },
      { label: 'Failover Chain', value: '3 Remote Models + Local' },
      { label: 'Non-Vehicle Shield', value: 'HTTP 422 Gate' },
    ],
    bulletPoints: [
      'Direct mobile phone camera integration without third-party native apps',
      'Zero hang policy: 12-second remote timeouts fail over immediately',
      'Non-vehicle imagery rejected with ImageNet top-3 classification diagnostics',
    ],
  },
];

export const InnovationsPage: React.FC = () => {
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
            <Layers className="w-3.5 h-3.5 text-[#2997FF]" />
            <span className="text-xs font-medium text-white/90 font-mono">
              Engineering Differentiators
            </span>
          </motion.div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
            <RevealText>Seven Technical Innovations.</RevealText>
            <br />
            <RevealText
              delay={0.15}
              className="bg-gradient-to-r from-[#2997FF] via-[#5AC8FA] to-white bg-clip-text text-transparent"
            >
              Zero Fabrications.
            </RevealText>
          </h1>

          <p className="max-w-2xl mx-auto text-base text-[#86868B] leading-relaxed">
            Every breakthrough in AutoDamage AI is grounded in verified code, empirical benchmarks,
            and production computer vision. Here is how our architecture advances beyond generic prototypes.
          </p>

          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/inspect"
              className="px-6 py-3 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-xs shadow-[0_0_20px_rgba(41,151,255,0.4)] flex items-center gap-2 transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Inspection</span>
            </Link>
            <Link
              to="/pipeline"
              className="px-5 py-3 rounded-full border border-white/10 hover:bg-white/[0.04] text-[#86868B] hover:text-white text-xs font-medium transition-all"
            >
              <span>Explore 3-Stage Pipeline</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Bento Grid of 7 Differentiators ─── */}
      <section className="py-20 max-w-7xl mx-auto px-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {INNOVATIONS.map((item, idx) => {
            const Icon = item.icon;
            const isFullWidth = idx === 0;

            return (
              <div
                key={item.id}
                className={isFullWidth ? 'md:col-span-2 lg:col-span-2' : ''}
              >
                <SpotlightCard className="p-7 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] h-full flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl ${item.accentBg} flex items-center justify-center shrink-0`}
                        >
                          <Icon className={`w-5 h-5 ${item.iconColor}`} />
                        </div>
                        <div>
                          <span className="text-[10px] font-mono text-[#86868B]">
                            INNOVATION {item.number}
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                            {item.title}
                          </h3>
                        </div>
                      </div>

                      <span className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-white/[0.04] text-[#86868B] border border-white/[0.08] hidden sm:inline">
                        {item.technicalPill}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-white/90 leading-snug">
                      {item.tagline}
                    </p>

                    <p className="text-xs text-[#86868B] leading-relaxed">
                      {item.description}
                    </p>

                    {/* Technical Metric Pills */}
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      {item.metrics.map((m, i) => (
                        <div
                          key={i}
                          className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-center"
                        >
                          <span className="text-[9px] uppercase font-mono text-[#86868B] block truncate">
                            {m.label}
                          </span>
                          <span className="text-xs font-bold text-white font-mono block mt-0.5 truncate">
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Bullet Highlights */}
                    <div className="space-y-2 pt-2">
                      {item.bulletPoints.map((bp, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-[#86868B]">
                          <Check className="w-3.5 h-3.5 text-[#30D158] shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{bp}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Closing CTA ─── */}
      <section className="py-24 bg-[#050811] border-t border-white/[0.06] text-center">
        <div className="max-w-4xl mx-auto px-6 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Test all seven innovations on a genuine vehicle.
          </h2>
          <p className="text-sm text-[#86868B] max-w-xl mx-auto">
            Upload your own photo or choose from real samples in our verified test directory.
          </p>
          <div className="pt-2">
            <Link
              to="/inspect"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-xs shadow-[0_0_25px_rgba(41,151,255,0.4)] transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Inspection</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default InnovationsPage;
