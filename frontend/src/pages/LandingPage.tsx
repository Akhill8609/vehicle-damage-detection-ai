import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  GitBranch,
  Layers,
  Cpu,
  BarChart3,
  UploadCloud,
  Sparkles,
  ChevronRight,
  Database,
  Activity,
} from 'lucide-react';
import { BackendHealth, AssessmentResponse } from '../types';
import { fetchBackendHealth, fetchAssessments } from '../api';
import {
  SpotlightCard,
  AnimatedCounter,
  FadeUpSection,
  RevealText,
  appleEase,
} from '../components/motion';
import { PageErrorBoundary } from '../components/PageErrorBoundary';
import { VisionLabShowcase } from '../components/VisionLabShowcase';

const VehicleScene = lazy(() => import('../components/VehicleScene'));

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [recordsCount, setRecordsCount] = useState<number>(0);
  const [recentRecords, setRecentRecords] = useState<AssessmentResponse[]>([]);
  const [isDropHovered, setIsDropHovered] = useState(false);
  const dropInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.allSettled([fetchBackendHealth(), fetchAssessments()])
      .then(([healthRes, assessRes]) => {
        if (!isMounted) return;
        if (healthRes.status === 'fulfilled') setHealth(healthRes.value);
        if (assessRes.status === 'fulfilled' && assessRes.value) {
          setRecordsCount(assessRes.value.length);
          setRecentRecords(assessRes.value.slice(0, 3));
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleQuickDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDropHovered(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      navigate('/inspect', { state: { preloadedFile: droppedFile } });
    }
  };

  const handleQuickFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      navigate('/inspect', { state: { preloadedFile: selectedFile } });
    }
  };

  const isModelReady = health?.model?.is_ready === true;
  const catalogCount = health?.cost_model?.catalog_count ?? 196;
  const costR2 = health?.cost_model?.r2_score ?? 0.9992;

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] font-sans selection:bg-[#2997FF] selection:text-white">
      {/* ─── Act 1: The Interactive 3D Hero Stage ─── */}
      <section className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden bg-black pt-8 pb-16">
        {/* Three.js Interactive 3D Vehicle Stage */}
        <div className="absolute inset-0 z-0 pointer-events-auto">
          <PageErrorBoundary fallbackTitle="3D Stage Preview">
            <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
              <VehicleScene />
            </Suspense>
          </PageErrorBoundary>
        </div>

        {/* Ambient Studio Lighting Gradients */}
        <div className="absolute inset-0 z-10 bg-radial-gradient from-transparent via-black/45 to-black pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black via-black/80 to-transparent z-10 pointer-events-none" />

        {/* Hero Copy & Dynamic CTAs */}
        <div className="relative z-20 max-w-5xl mx-auto px-6 text-center space-y-7 pt-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: appleEase }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-inner"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2997FF]" />
            <span className="text-xs font-medium text-white/90 tracking-wide">
              Commercial-Grade Hybrid Computer Vision & Repair AI
            </span>
          </motion.div>

          <div className="space-y-3">
            <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter text-white leading-[1.05]">
              <RevealText>See Every Dent.</RevealText>
              <br />
              <RevealText
                delay={0.15}
                className="bg-gradient-to-r from-[#2997FF] via-[#5AC8FA] to-white bg-clip-text text-transparent"
              >
                Know the Real Cost.
              </RevealText>
            </h1>

            <p className="max-w-2xl mx-auto text-base sm:text-lg text-[#86868B] leading-relaxed font-normal pt-2">
              Autonomous computer vision pipeline for Indian vehicles from Hatchbacks to Flagship Luxury.
              Multi-crop MobileNetV2, OpenCV Grad-CAM explainability, and calibrated ₹-repair forecasting.
            </p>
          </div>

          {/* High-Contrast Action Pills */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              to="/inspect"
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-sm shadow-[0_0_30px_rgba(41,151,255,0.45)] hover:shadow-[0_0_40px_rgba(41,151,255,0.6)] transition-all duration-300"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Inspection</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/pipeline"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-white font-semibold text-sm backdrop-blur-md transition-all duration-300"
            >
              <GitBranch className="w-4 h-4 text-[#2997FF]" />
              <span>Explore 3-Stage Pipeline</span>
            </Link>
          </div>

          {/* Quick-Drop Strip right below hero */}
          <div className="max-w-2xl mx-auto pt-6">
            <input
              ref={dropInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
              onChange={handleQuickFileSelect}
              className="hidden"
            />
            <div
              onDrop={handleQuickDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDropHovered(true);
              }}
              onDragLeave={() => setIsDropHovered(false)}
              onClick={() => dropInputRef.current?.click()}
              className={`p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer backdrop-blur-2xl flex items-center justify-between gap-3 text-left ${
                isDropHovered
                  ? 'bg-[#2997FF]/15 border-[#2997FF] shadow-[0_0_30px_rgba(41,151,255,0.3)]'
                  : 'bg-white/[0.03] border-white/10 hover:border-white/20 hover:bg-white/[0.05]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2997FF]/10 text-[#2997FF] border border-[#2997FF]/20 flex items-center justify-center shrink-0">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-white block">
                    Instant Drop-to-Inspect
                  </span>
                  <span className="text-[11px] text-[#86868B] font-mono">
                    Drop a car photo or walkaround .mp4 right here to analyze in one gesture
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] text-white text-[11px] font-mono shrink-0 border border-white/[0.08]">
                <span>Browse</span>
                <ChevronRight className="w-3 h-3 text-[#86868B]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Act 2: Interactive AI Vision & Explainability Lab ─── */}
      <section className="py-20 bg-[#050811] border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6">
          <VisionLabShowcase />
        </div>
      </section>

      {/* ─── Act 3: Live Workspace Activity & Telemetry ─── */}
      <section className="py-24 bg-black border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <FadeUpSection className="text-center space-y-3">
            <span className="text-xs font-mono font-medium text-[#2997FF] tracking-widest uppercase">
              Production Observability
            </span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Live Workspace Activity
            </h2>
            <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#86868B]">
              Real-time telemetry from our running FastAPI engine and recent SQLite vehicle inspection records.
            </p>
          </FadeUpSection>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Real-Time Live Telemetry Pulse (6 cols) */}
            <div className="lg:col-span-6 flex flex-col">
              <SpotlightCard className="p-7 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#30D158]" />
                      <span className="text-xs font-mono uppercase font-semibold text-white tracking-wider">
                        FastAPI Runtime Health Pulse
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#30D158]/15 text-[#30D158] text-[10px] font-mono font-bold border border-[#30D158]/30">
                      LIVE • PORT 8000
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <span className="text-[10px] uppercase font-mono text-[#86868B] block">
                        MobileNetV2 CNN
                      </span>
                      <div className="text-base font-bold text-white font-mono flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isModelReady ? 'bg-[#30D158]' : 'bg-amber-400'
                          }`}
                        />
                        <span>{isModelReady ? 'Active' : 'Standby'}</span>
                      </div>
                      <span className="text-[10px] text-[#86868B] font-mono block">
                        224×224 RGB • 71.84% Test
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <span className="text-[10px] uppercase font-mono text-[#86868B] block">
                        Indian Cars Catalog
                      </span>
                      <div className="text-base font-bold text-white font-mono">
                        <AnimatedCounter value={catalogCount} suffix=" Models" />
                      </div>
                      <span className="text-[10px] text-[#86868B] font-mono block">
                        Alto to Mercedes GLS
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <span className="text-[10px] uppercase font-mono text-[#86868B] block">
                        Cost ML Regression
                      </span>
                      <div className="text-base font-bold text-[#30D158] font-mono">
                        R² {costR2.toFixed(4)}
                      </div>
                      <span className="text-[10px] text-[#86868B] font-mono block">
                        Panel-Aware MultiOutput
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <span className="text-[10px] uppercase font-mono text-[#86868B] block">
                        Audit Database
                      </span>
                      <div className="text-base font-bold text-white font-mono flex items-center gap-2">
                        <Database className="w-3.5 h-3.5 text-[#2997FF]" />
                        <span>{recordsCount} Saved</span>
                      </div>
                      <span className="text-[10px] text-[#86868B] font-mono block">
                        SQLite Persistent Log
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <Link
                    to="/dashboard"
                    className="text-[#2997FF] hover:text-[#5AC8FA] font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>Open Command Center</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    to="/history"
                    className="text-[#86868B] hover:text-white font-mono text-[11px] flex items-center gap-1 transition-colors"
                  >
                    <span>Audit History ({recordsCount})</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              </SpotlightCard>
            </div>

            {/* Right: Recent SQLite Inspections (6 cols) */}
            <div className="lg:col-span-6 flex flex-col">
              <SpotlightCard className="p-7 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#2997FF]" />
                      <span className="text-xs font-mono uppercase font-semibold text-white tracking-wider">
                        Recent SQLite Assessments
                      </span>
                    </div>
                    <Link
                      to="/history"
                      className="text-[10px] font-mono text-[#2997FF] hover:underline"
                    >
                      View All &rarr;
                    </Link>
                  </div>

                  {recentRecords.length > 0 ? (
                    <div className="space-y-2.5">
                      {recentRecords.map((rec) => {
                        const recId = rec.assessment_id || (rec as any).id || '';
                        const severity = rec.predicted_class || rec.overall_severity || 'moderate';
                        const makeModel = rec.matched_catalog_vehicle || (rec as any).vehicle_make_model || 'Vehicle';
                        const plate = rec.detected_registration || (rec as any).vehicle_identifier || 'ID-ACTIVE';

                        return (
                          <Link
                            key={recId}
                            to={`/results/${recId}`}
                            className="p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] flex items-center justify-between transition-colors group block"
                          >
                            <div className="space-y-0.5">
                              <span className="text-xs font-semibold text-white group-hover:text-[#2997FF] transition-colors block">
                                {makeModel}
                              </span>
                              <span className="text-[10px] font-mono text-[#86868B] block">
                                {plate} • {recId.slice(0, 8)}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                                  severity === 'undamaged'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : severity === 'minor'
                                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                    : severity === 'moderate'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                }`}
                              >
                                {severity}
                              </span>
                              <ChevronRight className="w-4 h-4 text-[#86868B] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center space-y-3 my-auto">
                      <Camera className="w-8 h-8 text-[#2997FF] mx-auto opacity-80" />
                      <div>
                        <h4 className="text-xs font-bold text-white">No Inspections Recorded Yet</h4>
                        <p className="text-[11px] text-[#86868B] mt-0.5">
                          Run your first vehicle inspection using a single photo or walkaround video.
                        </p>
                      </div>
                      <Link
                        to="/inspect"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-md transition-all"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Run First Inspection</span>
                      </Link>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <Link
                    to="/inspect"
                    className="text-[#2997FF] hover:text-[#5AC8FA] font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>+ New Inspection</span>
                  </Link>

                  <span className="text-[11px] font-mono text-[#86868B]">
                    SQLite Audit Active
                  </span>
                </div>
              </SpotlightCard>
            </div>
          </div>

          {/* Dedicated Gateway Portals to Other Routes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <Link to="/pipeline" className="group block">
              <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] group-hover:border-[#2997FF]/40 transition-all h-full flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-[#2997FF]/15 border border-[#2997FF]/25 text-[#2997FF] flex items-center justify-center">
                    <GitBranch className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white group-hover:text-[#2997FF] transition-colors">
                    The 3-Stage Hybrid Pipeline
                  </h4>
                  <p className="text-xs text-[#86868B]">
                    Stage-by-stage deep dive: Gemini Vision, Multi-Crop CNN, Grad-CAM, & ML pricing.
                  </p>
                </div>
                <div className="pt-4 flex items-center gap-1 text-xs text-[#2997FF] font-semibold">
                  <span>Explore Architecture</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </SpotlightCard>
            </Link>

            <Link to="/innovations" className="group block">
              <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] group-hover:border-[#2997FF]/40 transition-all h-full flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/25 text-purple-400 flex items-center justify-center">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                    Seven Key Innovations
                  </h4>
                  <p className="text-xs text-[#86868B]">
                    Walkaround video, Grad-CAM explainability, ₹0 intact guarantee, IRDAI advisor.
                  </p>
                </div>
                <div className="pt-4 flex items-center gap-1 text-xs text-purple-400 font-semibold">
                  <span>View Bento Grid</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </SpotlightCard>
            </Link>

            <Link to="/architecture" className="group block">
              <SpotlightCard className="p-5 bg-[#050811]/90 backdrop-blur-2xl border border-white/[0.08] group-hover:border-[#2997FF]/40 transition-all h-full flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-[#30D158] flex items-center justify-center">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white group-hover:text-[#30D158] transition-colors">
                    Architecture Blueprint
                  </h4>
                  <p className="text-xs text-[#86868B]">
                    Module topologies, REST endpoints, security isolation, and benchmark audits.
                  </p>
                </div>
                <div className="pt-4 flex items-center gap-1 text-xs text-[#30D158] font-semibold">
                  <span>Inspect Modules</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </SpotlightCard>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Act 4: Minimal Full-Bleed Closing CTA ─── */}
      <section className="relative py-28 bg-[#050811] overflow-hidden border-t border-white/[0.06]">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#2997FF]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-8">
          <FadeUpSection className="space-y-3">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Ready to inspect with surgical precision?
            </h2>
            <p className="max-w-xl mx-auto text-sm sm:text-base text-[#86868B]">
              Launch an inspection in seconds. Supports high-resolution single photos, 360° walkaround videos, or live device camera streams.
            </p>
          </FadeUpSection>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/inspect"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white font-semibold text-sm shadow-[0_0_35px_rgba(41,151,255,0.4)] transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Inspection</span>
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-white font-semibold text-sm transition-all"
            >
              <BarChart3 className="w-4 h-4 text-[#2997FF]" />
              <span>Open Command Center</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
