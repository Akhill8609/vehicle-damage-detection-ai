import React, { Suspense, lazy, useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Brain,
  BarChart3,
  FileText,
  Shield,
  Layers,
  Clock,
  Database,
  ChevronDown,
  Cpu,
  Search,
  Wrench,
  Download,
  Menu,
  X,
  AlertTriangle,
  ShieldCheck,
  Building2,
  Store,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import { BackendHealth } from '../types';
import { fetchBackendHealth } from '../api';

const VehicleScene = lazy(() => import('../components/VehicleScene'));

/* ───── scroll-reveal hook ───── */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          obs.unobserve(el);
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, visible } = useReveal();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ───── scanning line overlay ───── */
function ScanLine() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10 landing-scan-line-container">
      <div className="landing-scan-line" />
    </div>
  );
}

/* ───── Top Public Navigation Header ───── */
function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetchBackendHealth()
      .then((data) => {
        if (isMounted) setHealth(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setHealthLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const isModelReady = health?.model?.is_ready === true;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#0d1219]/90 backdrop-blur-md border-b border-white/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Identity */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="h-8 w-8 rounded-lg bg-cobalt-600 border border-cobalt-500 flex items-center justify-center text-white shadow-subtle group-hover:bg-cobalt-500 transition-colors">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-white group-hover:text-cobalt-300 transition-colors">
                  AutoDamage AI
                </span>
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-white/10 text-white/70 border border-white/15">
                  PBL
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <nav className="hidden lg:flex items-center gap-6 text-xs text-white/70 font-medium">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors">
              Capabilities
            </a>
            <a href="#severity-tiers" className="hover:text-white transition-colors">
              Severity Tiers
            </a>
            <a href="#repair-economics" className="hover:text-white transition-colors">
              Repair Economics
            </a>
            <a href="#model-specs" className="hover:text-white transition-colors">
              Model Specs
            </a>
            <a href="#limitations" className="hover:text-white transition-colors">
              Limitations
            </a>
          </nav>

          {/* Right Action Controls */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Live Model Status Badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-white/5 text-[11px] font-mono text-white/80">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  healthLoading
                    ? 'bg-slate-400 animate-pulse'
                    : isModelReady
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-amber-400'
                }`}
              />
              <span>
                {healthLoading
                  ? 'Connecting...'
                  : isModelReady
                  ? 'MobileNetV2 Active'
                  : 'Backend Standby'}
              </span>
            </div>

            <Link
              to="/dashboard"
              className="px-3.5 py-1.5 rounded-lg border border-white/20 hover:border-white/40 hover:bg-white/5 text-white text-xs font-semibold transition-all"
            >
              Dashboard
            </Link>

            <Link
              to="/inspection/new"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-subtle transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Start Inspection</span>
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0d1219] border-t border-white/10 px-4 py-4 space-y-2 shadow-2xl">
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            How It Works
          </a>
          <a
            href="#capabilities"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            Capabilities
          </a>
          <a
            href="#severity-tiers"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            Severity Tiers
          </a>
          <a
            href="#repair-economics"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            Repair Economics
          </a>
          <a
            href="#model-specs"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            Model Architecture
          </a>
          <a
            href="#limitations"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/5"
          >
            Engineering Scope & Disclaimers
          </a>

          <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
            <Link
              to="/dashboard"
              className="text-center px-3 py-2 rounded-lg border border-white/20 text-white text-xs font-semibold"
            >
              Dashboard
            </Link>
            <Link
              to="/inspection/new"
              className="text-center px-3 py-2 rounded-lg bg-cobalt-600 text-white text-xs font-semibold"
            >
              Start Inspection
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ───── Hero Section with 3D Automotive Scene ───── */
function Hero() {
  return (
    <section className="relative min-h-[100vh] pt-20 flex items-center justify-center overflow-hidden bg-graphite">
      {/* 3D Vehicle Background Canvas */}
      <div className="absolute inset-0 z-0">
        <Suspense fallback={<div className="absolute inset-0 bg-graphite" />}>
          <VehicleScene />
        </Suspense>
      </div>

      {/* Laser scan line overlay */}
      <ScanLine />

      {/* Atmospheric gradient overlay for typography readability */}
      <div className="absolute inset-0 z-10 bg-gradient-to-b from-graphite/70 via-graphite/45 to-graphite/95 pointer-events-none" />

      {/* Hero Content */}
      <div className="relative z-20 max-w-5xl mx-auto px-6 text-center space-y-7 landing-hero-content py-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-cobalt-400 animate-pulse" />
          <span className="text-xs font-medium text-white/85 tracking-wide">
            MobileNetV2 Deep Learning • 224×224 RGB Pipeline
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.08]">
          AI-Powered Vehicle
          <br />
          <span className="text-cobalt-400">Damage Assessment</span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/70 leading-relaxed font-normal">
          Automated computer vision severity classification across four trained tiers, integrated
          with transparent indicative repair cost benchmarking between Authorized Dealerships and
          Verified Multibrand Workshops.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <Link
            to="/inspection/new"
            className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white font-semibold text-sm shadow-lg shadow-cobalt-600/30 transition-all active:scale-[0.97]"
          >
            <Camera className="w-4.5 h-4.5" />
            <span>Start an Inspection</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/10 text-white font-semibold text-sm transition-all"
          >
            <BarChart3 className="w-4 h-4 text-cobalt-400" />
            <span>Open Command Center</span>
          </Link>

          <a
            href="#how-it-works"
            className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-xl text-white/60 hover:text-white font-medium text-xs transition-all"
          >
            <span>Explore Pipeline</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Live System Provenance Highlights */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-6 text-left">
          <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-mono text-white/50 block">Architecture</span>
            <span className="text-xs font-bold text-white font-mono">MobileNetV2</span>
          </div>
          <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-mono text-white/50 block">Held-Out Accuracy</span>
            <span className="text-xs font-bold text-white font-mono tabular-nums">71.84% (419 test)</span>
          </div>
          <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-mono text-white/50 block">Inference Speed</span>
            <span className="text-xs font-bold text-white font-mono">~50 ms Warm CPU</span>
          </div>
          <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] uppercase font-mono text-white/50 block">Output Format</span>
            <span className="text-xs font-bold text-white font-mono">4-Class Softmax</span>
          </div>
        </div>
      </div>

      {/* Bottom edge gradient blend */}
      <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#0a0f18] to-transparent z-20 pointer-events-none" />
    </section>
  );
}

/* ───── How It Works (Workflow Pipeline) ───── */
const steps = [
  {
    icon: Camera,
    title: '1. Ingest Photograph',
    desc: 'Attach genuine vehicle damage imagery (JPEG, PNG, WebP up to 50MB) via drag-and-drop or file selector.',
  },
  {
    icon: Brain,
    title: '2. Deep Learning Inference',
    desc: 'Bilinear normalization to 224×224 RGB tensor with internal [-1.0, 1.0] rescaling and feature extraction.',
  },
  {
    icon: Search,
    title: '3. Softmax Classification',
    desc: 'Generates full 4-tier probability distribution across Undamaged, Minor, Moderate, and Severe categories.',
  },
  {
    icon: Wrench,
    title: '4. Comparative Economics',
    desc: 'Calibrates indicative repair costs between Authorized Dealerships and Verified Multibrand Workshops.',
  },
  {
    icon: Download,
    title: '5. Audit Record & PDF Export',
    desc: 'Persists assessment to relational SQLite database and compiles formal ReportLab PDF inspection reports.',
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-24 sm:py-32 bg-[#0a0f18]">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-mono font-medium text-cobalt-400 tracking-widest uppercase">
              End-to-End Execution Flow
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Inspection Workflow Pipeline
            </h2>
            <p className="max-w-xl mx-auto text-sm text-white/60">
              Five systematic stages from raw panel photograph to itemized repair economics and audit archiving.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 90}>
              <div className="group relative p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] hover:border-cobalt-500/40 hover:bg-white/[0.06] transition-all duration-300 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-cobalt-600/15 border border-cobalt-500/25 flex items-center justify-center text-cobalt-400 group-hover:bg-cobalt-600/30 transition-colors">
                    <step.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                  <p className="text-xs text-white/50 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── Product Capabilities ───── */
const features = [
  {
    icon: Brain,
    title: 'AI Severity Classification',
    desc: 'Calibrated MobileNetV2 transfer-learning categorizes panel damage across four discrete severity classes with softmax confidence scores.',
  },
  {
    icon: BarChart3,
    title: 'Comparative Repair Estimates',
    desc: 'Itemized cost breakdowns comparing Authorized OEM Dealerships with Verified Multibrand Workshops, scaled by vehicle segment.',
  },
  {
    icon: Database,
    title: 'Relational SQLite Persistence',
    desc: 'Every assessment is saved with audit timestamps, vehicle identifiers, model outputs, latency figures, and comparative quotes.',
  },
  {
    icon: FileText,
    title: 'ReportLab PDF Generation',
    desc: 'Backend Python ReportLab engine generates formal audit summaries and printable repair quotes ready for archiving.',
  },
  {
    icon: Layers,
    title: '4-Tier Probability Output',
    desc: 'Complete probability vector across all four trained classes for every inference, providing transparent decision confidence.',
  },
  {
    icon: Shield,
    title: 'Benchmark Transparency',
    desc: 'Audited benchmark accuracy (71.84%) and Macro F1 (66.31%) on 419 held-out test samples are strictly separated from single-image confidence.',
  },
];

function Features() {
  return (
    <section id="capabilities" className="py-24 sm:py-32 bg-porcelain">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-mono font-medium text-cobalt-600 tracking-widest uppercase">
              System Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight">
              Engineered for Automotive Intelligence
            </h2>
            <p className="max-w-xl mx-auto text-sm text-slate-500">
              A comprehensive inspection and repair economics system with production-minded engineering rigor.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat, i) => (
            <Reveal key={feat.title} delay={i * 80}>
              <div className="group p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-cobalt-200 hover:shadow-card-hover transition-all duration-300 h-full">
                <div className="w-10 h-10 rounded-xl bg-cobalt-50 border border-cobalt-100 flex items-center justify-center text-cobalt-600 mb-4 group-hover:bg-cobalt-100 transition-colors">
                  <feat.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-navy-900 mb-2">{feat.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{feat.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── Canonical 4-Tier Severity Overview ───── */
const severityTiers = [
  {
    tier: 'CLASS 0',
    title: 'Undamaged',
    accentColor: 'border-emerald-200 bg-emerald-50/60 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description:
      'Factory panel alignment, pristine clear-coat, and zero structural deformation. No impact marks or scratches.',
    repairOutlay: 'Parts: ₹0 • Labor: ₹0',
    inspectionFee: 'Inspection Check: ₹500 (Local) – ₹1,500 (Dealership)',
    turnaround: '1 Working Day',
  },
  {
    tier: 'CLASS 1',
    title: 'Minor Severity',
    accentColor: 'border-sky-200 bg-sky-50/60 text-sky-900',
    badge: 'bg-sky-100 text-sky-800 border-sky-300',
    description:
      'Superficial clear-coat scuffs, shallow scratches under 5 cm, localized bumper abrasions without structural fracture.',
    repairOutlay: 'Parts: ₹1,200 – ₹3,500 • Labor: ₹2,200 – ₹4,500',
    inspectionFee: 'Buffing, Rubbing & Spot Touch-up',
    turnaround: '1 – 2 Working Days',
  },
  {
    tier: 'CLASS 2',
    title: 'Moderate Severity',
    accentColor: 'border-amber-200 bg-amber-50/60 text-amber-900',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    description:
      'Deep panel crease dents, bumper bracket detachment, headlamp/taillamp fracture, multi-stage paint damage.',
    repairOutlay: 'Parts: ₹8,500 – ₹16,500 • Labor: ₹6,500 – ₹11,500',
    inspectionFee: 'Panel Beating & Multi-Stage Baking Repaint',
    turnaround: '3 – 5 Working Days',
  },
  {
    tier: 'CLASS 3',
    title: 'Severe Damage',
    accentColor: 'border-rose-200 bg-rose-50/60 text-rose-900',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    description:
      'Major structural impact, crumpled crumple zones, chassis deformation, radiator/suspension damage.',
    repairOutlay: 'Parts: ₹32,000 – ₹55,000+ • Labor: ₹16,000 – ₹28,000+',
    inspectionFee: 'Chassis Pulling Jig, Panel Replacement, Respray',
    turnaround: '8 – 14 Working Days',
  },
];

function SeverityTiersSection() {
  return (
    <section id="severity-tiers" className="py-24 sm:py-32 bg-white border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-mono font-medium text-cobalt-600 tracking-widest uppercase">
              Classification Taxonomy
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight">
              4 Canonical Severity Tiers
            </h2>
            <p className="max-w-xl mx-auto text-sm text-slate-500">
              The model evaluates vehicle imagery against four discrete classes with standardized repair scope assumptions.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {severityTiers.map((tier, i) => (
            <Reveal key={tier.tier} delay={i * 90}>
              <div
                className={`p-5 rounded-2xl border ${tier.accentColor} space-y-4 h-full flex flex-col justify-between`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/90 border border-current">
                      {tier.tier}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full border ${tier.badge}`}
                    >
                      {tier.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{tier.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-200/60 space-y-1.5 text-[11px] font-mono">
                  <div className="font-semibold text-navy-900">{tier.repairOutlay}</div>
                  <div className="text-slate-500">{tier.inspectionFee}</div>
                  <div className="text-slate-400">Turnaround: {tier.turnaround}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/inspection/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-700 text-white text-xs font-semibold shadow-subtle transition-all"
          >
            <span>Test Model with Vehicle Photograph</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───── Comparative Repair-Cost Economics Section ───── */
function RepairEconomicsSection() {
  return (
    <section id="repair-economics" className="py-24 sm:py-32 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-mono font-medium text-cobalt-600 tracking-widest uppercase">
              Workshop Economics
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight">
              Authorized Dealership vs. Multibrand Workshop
            </h2>
            <p className="max-w-xl mx-auto text-sm text-slate-500">
              Comparative repair cost calculations calibrated by vehicle body segment and itemized parts/labor matrices.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Dual Workshop Economics Model */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Building2 className="w-4 h-4 text-slate-700" />
                  <h3 className="text-sm font-bold text-navy-900">Authorized Dealership</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                    <span>100% Genuine OEM factory-stamped replacement panels</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                    <span>Dedicated climate-controlled baking booths and factory paint code</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                    <span>Higher labor rates reflecting brand overhead and warranties</span>
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Store className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-navy-900">Verified Multibrand Workshop</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>High-grade OES or certified equivalent aftermarket panels</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>Expert panel beating & high-grade 2K urethane paint refinishing</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>35% to 50% cost reduction for equivalent cosmetic repairs</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Zero Repair Cost for Undamaged Highlight */}
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">
                  Zero Repair Outlay for Undamaged Vehicles
                </strong>
                <span className="text-emerald-900 text-[11px] leading-relaxed">
                  Vehicles classified as Undamaged strictly incur ₹0 parts cost and ₹0 repair labor.
                  The displayed values reflect only standard multi-point safety & diagnostic check fees (₹500 to ₹1,500).
                </span>
              </div>
            </div>
          </div>

          {/* Right: Vehicle Segment Multipliers */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-cobalt-600" />
                Segment Multipliers
              </span>
              <span className="text-[11px] font-mono text-slate-400">Baseline Matrix v1.0</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-navy-900 block">Hatchback</span>
                  <span className="text-[11px] text-slate-400">Swift, i20, Polo, Altroz</span>
                </div>
                <span className="font-mono font-bold text-navy-900">1.00× (Base)</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-navy-900 block">Sedan</span>
                  <span className="text-[11px] text-slate-400">City, Verna, Ciaz, Slavia</span>
                </div>
                <span className="font-mono font-bold text-navy-900">1.25×</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-navy-900 block">SUV / Crossover</span>
                  <span className="text-[11px] text-slate-400">Creta, Seltos, Harrier, Fortuner</span>
                </div>
                <span className="font-mono font-bold text-navy-900">1.55×</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-navy-900 block">Luxury / Premium</span>
                  <span className="text-[11px] text-slate-400">Mercedes C-Class, BMW 3-Series</span>
                </div>
                <span className="font-mono font-bold text-navy-900">2.80×</span>
              </div>
            </div>

            <Link
              to="/costs"
              className="w-full text-center block px-4 py-2 rounded-lg bg-cobalt-600 hover:bg-cobalt-700 text-white text-xs font-semibold shadow-subtle transition-colors"
            >
              Launch Interactive Repair Economics Engine →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───── Transparent Model Performance ───── */
function TechnicalCredibility() {
  return (
    <section id="model-specs" className="py-24 sm:py-32 bg-white border-t border-slate-100">
      <div className="max-w-5xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-mono font-medium text-cobalt-600 tracking-widest uppercase">
              Model Performance Audit
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight">
              Technical Credibility & Benchmark Metrics
            </h2>
            <p className="max-w-xl mx-auto text-sm text-slate-500">
              Verified evaluation metrics measured on an independent held-out test split of 419 images.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Reveal delay={0}>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <Cpu className="w-6 h-6 text-cobalt-600 mx-auto" />
              <div className="text-xs font-mono text-slate-400 uppercase">Architecture</div>
              <div className="text-lg font-bold text-navy-900">MobileNetV2</div>
              <p className="text-xs text-slate-500">
                Depthwise separable convolutions with inverted residuals and linear bottlenecks.
                Input tensor: 224 × 224 × 3 RGB float32.
              </p>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <BarChart3 className="w-6 h-6 text-cobalt-600 mx-auto" />
              <div className="text-xs font-mono text-slate-400 uppercase">Held-Out Benchmark</div>
              <div className="flex items-center justify-center gap-4">
                <div>
                  <div className="text-2xl font-bold text-navy-900 font-mono tabular-nums">71.84%</div>
                  <div className="text-[11px] text-slate-400">Accuracy</div>
                </div>
                <div className="w-px h-10 bg-slate-200" />
                <div>
                  <div className="text-2xl font-bold text-navy-900 font-mono tabular-nums">66.31%</div>
                  <div className="text-[11px] text-slate-400">Macro F1</div>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Measured on 419 independent held-out test samples never seen during training.
              </p>
            </div>
          </Reveal>

          <Reveal delay={240}>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <Clock className="w-6 h-6 text-cobalt-600 mx-auto" />
              <div className="text-xs font-mono text-slate-400 uppercase">Inference Runtime</div>
              <div className="text-lg font-bold text-navy-900 font-mono">~50 ms</div>
              <p className="text-xs text-slate-500">
                Single-image CPU inference via FastAPI serving pipeline.
                Softmax confidence is distinct from dataset-level accuracy.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal delay={300}>
          <div className="mt-8 p-4 rounded-xl bg-cobalt-50/70 border border-cobalt-100 text-xs text-cobalt-950 text-center leading-relaxed">
            <strong>Rigor in Confidence vs. Accuracy:</strong> The 71.84% accuracy is an empirical benchmark on the 419 held-out test split.
            Per-image softmax confidence indicates the model's posterior probability for that single input —
            a high confidence score does not guarantee ground-truth correctness without panel cross-reference.
          </div>
        </Reveal>

        <div className="mt-6 text-center">
          <Link
            to="/model"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt-600 hover:text-cobalt-800 transition-colors"
          >
            <span>Explore Complete Neural Network Topology & Layer Flow</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───── Operational Scope & Engineering Limitations ───── */
function LimitationsSection() {
  return (
    <section id="limitations" className="py-20 sm:py-28 bg-white border-t border-slate-200/80">
      <div className="max-w-5xl mx-auto px-6">
        <Reveal>
          <div className="text-center space-y-3 mb-12">
            <span className="text-xs font-mono font-medium text-slate-400 tracking-widest uppercase">
              Academic & Operational Scope
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Engineering Scope & Methodological Disclaimers
            </h2>
            <p className="max-w-xl mx-auto text-xs sm:text-sm text-slate-500">
              Clear boundaries regarding computer vision capability, optical limitations, and comparative repair estimates.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-slate-600">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-navy-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Single 2D Image Angle</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Assessment is executed from a single uploaded panel photograph. Occluded structural damage, frame deformation, or chassis alignment flaws behind intact exterior panels cannot be evaluated through optical 2D vision alone.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-navy-900">
              <Info className="w-4 h-4 text-cobalt-600 shrink-0" />
              <span>Comparative Academic Estimates</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Repair figures represent algorithmic baseline estimates based on configurable industry parameters (ml/cost_matrix.json). They do not constitute formal insurance claim adjustments or binding commercial quotations.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-navy-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Physical Ramp Verification</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              For vehicles evaluated with Moderate or Severe damage, a physical hoist or ramp inspection by a certified automotive technician is strongly recommended before authorizing structural realignment or part replacement.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───── Final Call To Action ───── */
function FinalCTA() {
  return (
    <section className="relative py-24 sm:py-32 bg-graphite overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-cobalt-900/30 via-transparent to-transparent pointer-events-none" />
      <div className="relative z-10 max-w-3xl mx-auto px-6 text-center space-y-6">
        <Reveal>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-[11px] font-mono text-white/70 mb-2">
            <span>IEEE PBL Engineering Project</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Ready to Inspect Your Vehicle?
          </h2>
          <p className="text-sm text-white/60 max-w-md mx-auto">
            Upload a vehicle photograph and receive AI-powered severity classification with comparative repair economics in seconds.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
            <Link
              to="/inspection/new"
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white font-semibold text-sm shadow-lg shadow-cobalt-600/25 transition-all active:scale-[0.97]"
            >
              <Camera className="w-4.5 h-4.5" />
              <span>Start Inspection Now</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 text-white font-semibold text-sm transition-all"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Open Dashboard</span>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───── Polished Footer ───── */
function Footer() {
  return (
    <footer className="bg-[#080c14] border-t border-white/10 py-12 text-xs text-white/40">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cobalt-600 flex items-center justify-center">
                <Layers className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-semibold text-white/90">AutoDamage AI</span>
            </div>
            <p className="text-white/40 leading-relaxed text-[11px]">
              Automated vehicle damage severity detection & comparative repair cost benchmarking system.
            </p>
          </div>

          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase text-white/60 tracking-wider">
              Product Navigation
            </span>
            <div className="space-y-2">
              <Link to="/dashboard" className="block hover:text-white transition-colors">
                Command Center
              </Link>
              <Link to="/inspection/new" className="block hover:text-white transition-colors">
                New Inspection
              </Link>
              <Link to="/costs" className="block hover:text-white transition-colors">
                Repair Economics
              </Link>
              <Link to="/history" className="block hover:text-white transition-colors">
                Inspection Registry
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase text-white/60 tracking-wider">
              Technical Architecture
            </span>
            <div className="space-y-2">
              <Link to="/model" className="block hover:text-white transition-colors">
                Model Architecture
              </Link>
              <span className="block text-white/40">MobileNetV2 (224×224 RGB)</span>
              <span className="block text-white/40">FastAPI • SQLite • ReportLab</span>
              <span className="block text-white/40">React • TypeScript • Three.js</span>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase text-white/60 tracking-wider">
              Audited Benchmark
            </span>
            <div className="space-y-2 font-mono tabular-nums text-[11px]">
              <span className="block">Held-Out Accuracy: 71.84%</span>
              <span className="block">Macro F1 Score: 66.31%</span>
              <span className="block">Test Split Size: 419 samples</span>
              <span className="block">Latency: ~50 ms warm</span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <span>AutoDamage AI — PBL Engineering System</span>
          <span className="text-white/30 text-center sm:text-right max-w-xl">
            All repair estimates are indicative algorithmic baseline calculations for comparative evaluation. They do not constitute binding commercial quotations or formal insurance claims.
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ───── Page Assembly ───── */
export const LandingPage: React.FC = () => {
  return (
    <div className="landing-page bg-graphite min-h-screen text-white font-sans selection:bg-cobalt-600 selection:text-white">
      <PublicNavbar />
      <Hero />
      <HowItWorks />
      <Features />
      <SeverityTiersSection />
      <RepairEconomicsSection />
      <TechnicalCredibility />
      <LimitationsSection />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default LandingPage;
