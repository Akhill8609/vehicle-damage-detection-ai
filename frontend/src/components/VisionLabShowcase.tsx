import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  Sparkles,
  Video,
  CheckCircle2,
  XCircle,
  Sliders,
  Cpu,
} from 'lucide-react';
import { SpotlightCard } from './motion';

type VisionMode = 'crops' | 'gradcam' | 'laplacian';

interface CropInfo {
  id: string;
  name: string;
  box: { top: string; left: string; width: string; height: string };
  role: string;
  coords: string;
}

const CROPS: CropInfo[] = [
  {
    id: 'full',
    name: '01 • Global Full Frame',
    box: { top: '5%', left: '5%', width: '90%', height: '90%' },
    role: 'Captures global vehicle silhouette, overall body proportions, and high-impact structural damage across the entire chassis.',
    coords: '[0.00, 0.00, 1.00, 1.00]',
  },
  {
    id: 'center',
    name: '02 • Center Body (70% Zoom)',
    box: { top: '15%', left: '15%', width: '70%', height: '70%' },
    role: 'Zooms into central bonnet, windshield cowl, and door pillars to eliminate background clutter and ground reflections.',
    coords: '[0.15, 0.15, 0.85, 0.85]',
  },
  {
    id: 'bumper',
    name: '03 • Lower Bumper & Valance',
    box: { top: '50%', left: '10%', width: '80%', height: '45%' },
    role: 'Isolates front/rear bumper covers, skid plates, lower grilles, and fog lamp housings where 62% of urban collisions occur.',
    coords: '[0.50, 0.10, 0.95, 0.90]',
  },
  {
    id: 'left_quarter',
    name: '04 • Left Fender & Lamp Cluster',
    box: { top: '15%', left: '5%', width: '45%', height: '75%' },
    role: 'Evaluates driver-side quarter panels, adaptive LED projector lamps, wheel arches, and front wing creasework.',
    coords: '[0.15, 0.05, 0.90, 0.50]',
  },
  {
    id: 'right_quarter',
    name: '05 • Right Quarter & Side Profile',
    box: { top: '15%', left: '50%', width: '45%', height: '75%' },
    role: 'Inspects passenger-side panels, rearview mirror caps, door skins, and rear wheel arch transitions.',
    coords: '[0.15, 0.50, 0.90, 0.95]',
  },
];

interface LaplacianFrame {
  id: number;
  time: string;
  angle: string;
  variance: number;
  accepted: boolean;
  reason: string;
}

const LAPLACIAN_FRAMES: LaplacianFrame[] = [
  {
    id: 1,
    time: '0.0s',
    angle: 'Front 3/4 Angle',
    variance: 88.4,
    accepted: true,
    reason: 'High spatial frequency in grille mesh and headlamp contours. Crisp sharp edges.',
  },
  {
    id: 2,
    time: '1.2s',
    angle: 'Transitional Orbit Pan',
    variance: 34.2,
    accepted: false,
    reason: 'Handheld operator motion blur. High spatial frequencies attenuated below 60.0 threshold.',
  },
  {
    id: 3,
    time: '2.4s',
    angle: 'Driver Side Profile',
    variance: 92.1,
    accepted: true,
    reason: 'Sharp door crease reflections and clean wheel rim geometry. High second-derivative magnitude.',
  },
  {
    id: 4,
    time: '3.6s',
    angle: 'Pavement Transition Pan',
    variance: 41.0,
    accepted: false,
    reason: 'Camera tilt and motion streak while technician walked around rear corner.',
  },
  {
    id: 5,
    time: '4.8s',
    angle: 'Rear Hatch & Bumper',
    variance: 86.5,
    accepted: true,
    reason: 'Crisp rear lamp clusters, license plate text, and bumper valance boundaries.',
  },
];

export const VisionLabShowcase: React.FC = () => {
  const [activeMode, setActiveMode] = useState<VisionMode>('crops');
  const [selectedCropIndex, setSelectedCropIndex] = useState<number>(2); // Default to bumper
  const [gradCamIntensity, setGradCamIntensity] = useState<number>(75);
  const [selectedFrameId, setSelectedFrameId] = useState<number>(1);

  const selectedCrop = CROPS[selectedCropIndex];
  const selectedFrame = LAPLACIAN_FRAMES.find((f) => f.id === selectedFrameId) || LAPLACIAN_FRAMES[0];

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-[#2997FF]">
          <Cpu className="w-3.5 h-3.5" />
          <span>Interactive AI Vision & Explainability Lab</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Inside the Inspection Engine.
        </h2>
        <p className="text-xs sm:text-sm text-[#86868B] leading-relaxed">
          Explore the spatial tensor decomposition, convolutional Grad-CAM explainability, and OpenCV keyframing algorithms powering our hybrid pipeline.
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex justify-center">
        <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setActiveMode('crops')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeMode === 'crops'
                ? 'bg-[#2997FF] text-white shadow-[0_0_15px_rgba(41,151,255,0.4)]'
                : 'text-[#86868B] hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>5-Crop Tensor Decomposition</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('gradcam')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeMode === 'gradcam'
                ? 'bg-[#2997FF] text-white shadow-[0_0_15px_rgba(41,151,255,0.4)]'
                : 'text-[#86868B] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Grad-CAM out_relu Activation</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('laplacian')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeMode === 'laplacian'
                ? 'bg-[#2997FF] text-white shadow-[0_0_15px_rgba(41,151,255,0.4)]'
                : 'text-[#86868B] hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>OpenCV Laplacian Sharpness</span>
          </button>
        </div>
      </div>

      {/* Main Studio Card */}
      <SpotlightCard className="p-6 sm:p-8 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08]">
        <AnimatePresence mode="wait">
          {/* ─── Mode 1: 5-Crop Spatial Decomposition ─── */}
          {activeMode === 'crops' && (
            <motion.div
              key="crops"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* Left Column: Interactive Vehicle Wireframe with Crop Overlays */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative aspect-[16/10] rounded-2xl bg-black border border-white/[0.08] overflow-hidden flex items-center justify-center p-6 shadow-inner">
                  {/* Subtle Grid Background */}
                  <div
                    className="absolute inset-0 opacity-15"
                    style={{
                      backgroundImage:
                        'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
                      backgroundSize: '24px 24px',
                    }}
                  />

                  {/* Vehicle Blueprint Silhouette */}
                  <svg
                    viewBox="0 0 540 240"
                    className="w-full h-full text-white/40 select-none"
                    fill="none"
                    stroke="currentColor"
                  >
                    {/* Chassis Outline */}
                    <path
                      d="M 50 150 C 50 120 70 100 120 95 L 180 90 L 250 50 L 360 50 L 440 90 L 490 105 C 520 115 530 135 530 160 L 525 175 L 470 175 C 470 150 440 150 440 175 L 170 175 C 170 150 140 150 140 175 L 50 175 Z"
                      strokeWidth="2.5"
                      stroke="rgba(255, 255, 255, 0.45)"
                    />
                    {/* Greenhouse Glass */}
                    <path
                      d="M 195 90 L 255 56 L 355 56 L 420 90 Z"
                      strokeWidth="1.8"
                      stroke="rgba(41, 151, 255, 0.5)"
                      fill="rgba(41, 151, 255, 0.05)"
                    />
                    {/* B-Pillar */}
                    <line x1="310" y1="56" x2="310" y2="90" strokeWidth="2" stroke="rgba(255,255,255,0.3)" />
                    {/* Wheels */}
                    <circle cx="155" cy="175" r="24" strokeWidth="2.5" stroke="#2997FF" />
                    <circle cx="155" cy="175" r="10" strokeWidth="1.5" stroke="rgba(255,255,255,0.5)" />
                    <circle cx="455" cy="175" r="24" strokeWidth="2.5" stroke="#2997FF" />
                    <circle cx="455" cy="175" r="10" strokeWidth="1.5" stroke="rgba(255,255,255,0.5)" />
                    {/* Door Line */}
                    <path d="M 230 92 L 230 170 M 310 92 L 310 170" strokeWidth="1.2" stroke="rgba(255,255,255,0.25)" />
                    {/* Headlamp Cluster */}
                    <path d="M 60 125 L 85 120 L 75 138 Z" fill="rgba(255, 214, 10, 0.3)" stroke="#FFD60A" strokeWidth="1.5" />
                  </svg>

                  {/* Dynamic Active Crop Bounding Box */}
                  <motion.div
                    key={selectedCrop.id}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      position: 'absolute',
                      top: selectedCrop.box.top,
                      left: selectedCrop.box.left,
                      width: selectedCrop.box.width,
                      height: selectedCrop.box.height,
                    }}
                    className="border-2 border-[#2997FF] bg-[#2997FF]/10 rounded-xl shadow-[0_0_20px_rgba(41,151,255,0.35)] pointer-events-none flex flex-col justify-between p-2"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#2997FF] bg-black/80 px-2 py-0.5 rounded border border-[#2997FF]/30 w-fit">
                      <span>CROP {selectedCropIndex + 1}</span>
                    </div>
                    <div className="text-right text-[10px] font-mono text-white/70 bg-black/80 px-2 py-0.5 rounded border border-white/10 w-fit ml-auto">
                      224 × 224 RGB
                    </div>
                  </motion.div>
                </div>

                {/* 5 Crop Selectors */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {CROPS.map((crop, idx) => (
                    <button
                      key={crop.id}
                      type="button"
                      onClick={() => setSelectedCropIndex(idx)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedCropIndex === idx
                          ? 'bg-[#2997FF]/15 border-[#2997FF] text-white shadow-[0_0_12px_rgba(41,151,255,0.25)]'
                          : 'bg-white/[0.03] border-white/[0.06] text-[#86868B] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="text-[10px] font-mono text-[#2997FF] block font-bold">
                        CROP {idx + 1}
                      </span>
                      <span className="text-xs font-medium truncate block mt-0.5">
                        {crop.name.split('• ')[1]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column: Deep Learning Mathematical Specs */}
              <div className="lg:col-span-5 space-y-5">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase text-[#2997FF] font-semibold tracking-wider">
                    Spatial Resolution Preservation
                  </span>
                  <h3 className="text-xl font-bold text-white">
                    {selectedCrop.name}
                  </h3>
                  <p className="text-xs text-[#86868B] leading-relaxed">
                    {selectedCrop.role}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-white/[0.06] space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between text-[#86868B]">
                    <span>Tensor Slice Coords:</span>
                    <span className="text-white font-semibold">{selectedCrop.coords}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#86868B]">
                    <span>Batched Tensor Shape:</span>
                    <span className="text-emerald-400 font-semibold">[5, 224, 224, 3]</span>
                  </div>
                  <div className="flex items-center justify-between text-[#86868B]">
                    <span>Input Rescaling:</span>
                    <span className="text-white font-semibold">tf.keras [-1.0, 1.0]</span>
                  </div>
                  <div className="flex items-center justify-between text-[#86868B]">
                    <span>Inference Execution:</span>
                    <span className="text-[#2997FF] font-semibold">Single Forward Pass</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#2997FF]/10 border border-[#2997FF]/25 space-y-1.5">
                  <span className="text-[11px] font-mono text-[#2997FF] font-bold uppercase">
                    Why 5-Crop Matters:
                  </span>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Standard 224×224 downsampling loses localized paint gouges and small bumper cracks. By batched cropping, our model retains sharp pixel density across localized zones, preventing false undamaged ratings.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ─── Mode 2: Grad-CAM out_relu Activation ─── */}
          {activeMode === 'gradcam' && (
            <motion.div
              key="gradcam"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* Left Column: Interactive Grad-CAM Heatmap Simulator */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative aspect-[16/10] rounded-2xl bg-black border border-white/[0.08] overflow-hidden flex items-center justify-center p-6 shadow-inner">
                  {/* Base Vehicle Shape */}
                  <svg
                    viewBox="0 0 540 240"
                    className="w-full h-full text-white/50 select-none"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path
                      d="M 50 150 C 50 120 70 100 120 95 L 180 90 L 250 50 L 360 50 L 440 90 L 490 105 C 520 115 530 135 530 160 L 525 175 L 470 175 C 470 150 440 150 440 175 L 170 175 C 170 150 140 150 140 175 L 50 175 Z"
                      strokeWidth="2.5"
                      stroke="rgba(255, 255, 255, 0.45)"
                    />
                    <path
                      d="M 195 90 L 255 56 L 355 56 L 420 90 Z"
                      strokeWidth="1.8"
                      stroke="rgba(41, 151, 255, 0.5)"
                      fill="rgba(41, 151, 255, 0.05)"
                    />
                    <circle cx="155" cy="175" r="24" strokeWidth="2.5" stroke="#2997FF" />
                    <circle cx="455" cy="175" r="24" strokeWidth="2.5" stroke="#2997FF" />
                  </svg>

                  {/* Grad-CAM Jet Colormap Radial Overlay */}
                  <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-150"
                    style={{
                      opacity: gradCamIntensity / 100,
                      background:
                        'radial-gradient(circle at 18% 58%, rgba(255, 0, 50, 0.85) 0%, rgba(255, 140, 0, 0.7) 18%, rgba(255, 220, 0, 0.5) 32%, rgba(0, 200, 255, 0.3) 48%, transparent 68%)',
                    }}
                  />

                  {/* Focal Center Annotation */}
                  <div className="absolute top-[52%] left-[15%] pointer-events-none">
                    <span className="relative flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 border border-white" />
                    </span>
                  </div>

                  <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-[10px] font-mono text-white/90">
                    Grad-CAM Layer: <span className="text-[#2997FF] font-bold">out_relu</span> (7×7×1280)
                  </div>
                  <div className="absolute bottom-4 right-4 bg-black/80 backdrop-blur-md px-3 py-1 rounded-full border border-rose-500/30 text-[10px] font-mono text-rose-300">
                    Peak Activation: <span className="font-bold">94.1% Focus</span>
                  </div>
                </div>

                {/* Heatmap Intensity Slider */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-white">
                    <Sliders className="w-4 h-4 text-[#2997FF]" />
                    <span className="font-medium">Heatmap Alpha Overlay</span>
                  </div>
                  <div className="flex items-center gap-3 flex-1 max-w-xs">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={gradCamIntensity}
                      onChange={(e) => setGradCamIntensity(Number(e.target.value))}
                      className="w-full accent-[#2997FF] cursor-pointer"
                    />
                    <span className="text-xs font-mono text-[#86868B] w-9 text-right font-semibold">
                      {gradCamIntensity}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Convolutional Gradient Math */}
              <div className="lg:col-span-5 space-y-5">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase text-[#2997FF] font-semibold tracking-wider">
                    Explainable AI (XAI)
                  </span>
                  <h3 className="text-xl font-bold text-white">
                    tf.GradientTape Backpropagation
                  </h3>
                  <p className="text-xs text-[#86868B] leading-relaxed">
                    Rather than relying on black-box predictions, our backend computes the exact spatial gradients of the predicted severity class with respect to the 1280 feature maps in MobileNetV2's final convolutional layer.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-white/[0.06] space-y-2.5 font-mono text-xs">
                  <div className="text-[#86868B] text-[11px]">Weight Importance Formula:</div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] text-[#2997FF] text-center font-bold tracking-wider">
                    αₖᶜ = (1/Z) Σᵢ Σⱼ (∂yᶜ / ∂Aᵢⱼᵏ)
                  </div>
                  <div className="text-[#86868B] text-[11px] pt-1">Heatmap Generation:</div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] text-emerald-400 text-center font-bold tracking-wider">
                    L_Grad-CAM = ReLU( Σₖ αₖᶜ Aᵏ )
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 space-y-1.5">
                  <span className="text-[11px] font-mono text-rose-300 font-bold uppercase">
                    Auditable Insurer Trust:
                  </span>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Both insurance adjusters and car owners can visually verify that the model's high severity rating is triggered by genuine metal crumples or lamp fractures, and not superficial paint reflections.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ─── Mode 3: OpenCV Laplacian Sharpness Filter ─── */}
          {activeMode === 'laplacian' && (
            <motion.div
              key="laplacian"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Timeline Strip */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="text-xs font-mono text-[#86868B] flex items-center justify-between">
                    <span>WALKAROUND VIDEO FRAME STRIP</span>
                    <span>THRESHOLD: Var(Laplacian) ≥ 60.0</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    {LAPLACIAN_FRAMES.map((frame) => (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => setSelectedFrameId(frame.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-36 ${
                          selectedFrameId === frame.id
                            ? 'bg-[#2997FF]/15 border-[#2997FF] shadow-[0_0_15px_rgba(41,151,255,0.3)]'
                            : frame.accepted
                            ? 'bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.05]'
                            : 'bg-rose-950/20 border-rose-900/30 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold text-white/60">
                            #{frame.id} ({frame.time})
                          </span>
                          {frame.accepted ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#30D158]" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                          )}
                        </div>

                        <div className="my-auto text-center">
                          <span className="text-xs font-semibold text-white block truncate">
                            {frame.angle.split(' ')[0]}
                          </span>
                          <span
                            className={`text-lg font-mono font-bold ${
                              frame.accepted ? 'text-[#30D158]' : 'text-rose-400'
                            }`}
                          >
                            {frame.variance}
                          </span>
                        </div>

                        <span
                          className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded text-center font-bold ${
                            frame.accepted
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {frame.accepted ? 'ACCEPTED' : 'REJECTED'}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Frame Detail Inspector */}
                  <div className="p-4 rounded-2xl bg-black/80 border border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#2997FF]">
                          Selected Frame #{selectedFrame.id}:
                        </span>
                        <span className="text-xs font-medium text-white">
                          {selectedFrame.angle}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono font-bold ${
                          selectedFrame.accepted ? 'text-[#30D158]' : 'text-rose-400'
                        }`}
                      >
                        Laplacian Variance: {selectedFrame.variance}
                      </span>
                    </div>
                    <p className="text-xs text-[#86868B] leading-relaxed">
                      {selectedFrame.reason}
                    </p>
                  </div>
                </div>

                {/* Right Column: Sharpness Filter Explanation */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase text-[#2997FF] font-semibold tracking-wider">
                      Temporal Keyframe Filtering
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      cv2.Laplacian Variance Gate
                    </h3>
                    <p className="text-xs text-[#86868B] leading-relaxed">
                      Technicians recording walkaround video naturally introduce motion blur when shifting positions. Our pipeline slices walkaround video into temporal bins and computes spatial second derivatives to discard blurred frames before CNN inference.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/60 border border-white/[0.06] space-y-2.5 font-mono text-xs">
                    <div className="flex items-center justify-between text-[#86868B]">
                      <span>Discrete Kernel:</span>
                      <span className="text-white">[[0, 1, 0], [1, -4, 1], [0, 1, 0]]</span>
                    </div>
                    <div className="flex items-center justify-between text-[#86868B]">
                      <span>Sharpness Metric:</span>
                      <span className="text-emerald-400 font-semibold">Var(Laplacian(Frame))</span>
                    </div>
                    <div className="flex items-center justify-between text-[#86868B]">
                      <span>Acceptance Floor:</span>
                      <span className="text-[#2997FF] font-semibold">≥ 60.0 Variance</span>
                    </div>
                    <div className="flex items-center justify-between text-[#86868B]">
                      <span>Aggregation Policy:</span>
                      <span className="text-amber-300 font-semibold">Peak Severity Across Bins</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                    <span className="text-[11px] font-mono text-emerald-300 font-bold uppercase">
                      Comprehensive 360° Assessment:
                    </span>
                    <p className="text-xs text-white/90 leading-relaxed">
                      By isolating the sharpest keyframe in each 60° walkaround sector, the system catches side impacts and rear clips that single photos miss, then generates a verifiable keyframe strip in the report.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SpotlightCard>
    </div>
  );
};

export default VisionLabShowcase;
