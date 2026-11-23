import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Menu,
  X,
  PlusCircle,
  BarChart3,
  History,
  Cpu,
  RefreshCw,
  Sparkles,
  GitBranch,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { BackendHealth } from '../types';
import { fetchBackendHealth } from '../api';
import { SystemStatusModal } from './SystemStatusModal';
import { appleEase } from './motion/AppleEasing';
import { PageTransition } from './PageTransition';
import { PageErrorBoundary } from './PageErrorBoundary';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/', label: 'Home', icon: Sparkles, end: true },
  { to: '/pipeline', label: 'Pipeline', icon: GitBranch, end: false },
  { to: '/innovations', label: 'Innovations', icon: Layers, end: false },
  { to: '/architecture', label: 'Architecture', icon: Cpu, end: false },
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3, end: false },
  { to: '/history', label: 'History', icon: History, end: false },
];

export const AppShell: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isSpecsModalOpen, setIsSpecsModalOpen] = useState(false);
  const location = useLocation();

  const loadHealth = async () => {
    try {
      setHealthLoading(true);
      const data = await fetchBackendHealth();
      setHealth(data);
      setHealthError(null);
    } catch (err: any) {
      setHealthError(err?.message || 'Failed to reach FastAPI backend service');
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isModelReady = health?.model?.is_ready === true;
  const isFullBleed = ['/', '/pipeline', '/innovations', '/architecture'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] flex flex-col font-sans selection:bg-[#2997FF] selection:text-white">
      {/* ─── Floating Sticky Obsidian Header (h-14) ─── */}
      <header className="sticky top-0 z-50 h-14 bg-black/75 backdrop-blur-2xl border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Left: Clean Titanium Logo */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#2997FF]/25 via-white/[0.05] to-transparent border border-white/10 flex items-center justify-center text-white shadow-[0_0_15px_rgba(41,151,255,0.25)] group-hover:border-[#2997FF]/40 transition-all duration-300">
                <span className="text-xs font-black tracking-tighter bg-gradient-to-r from-white via-white/90 to-[#2997FF] bg-clip-text text-transparent">
                  AD
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-white group-hover:text-[#2997FF] transition-colors">
                  AutoDamage AI
                </span>
              </div>
            </Link>

            {/* Center: Desktop Navigation with Animated Sliding Pill */}
            <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.08] backdrop-blur-xl">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 flex items-center gap-1.5 select-none ${
                      isActive ? 'text-white font-semibold' : 'text-[#86868B] hover:text-[#F5F5F7]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.div
                          layoutId="nav-active-pill"
                          className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/[0.15] shadow-[0_2px_12px_rgba(0,0,0,0.6)]"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <item.icon className="w-3.5 h-3.5 relative z-10" />
                      <span className="relative z-10">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Right: Live System Status Pill + Electric Blue Pill CTA */}
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsSpecsModalOpen(true)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-all cursor-pointer backdrop-blur-md ${
                  healthLoading
                    ? 'bg-white/[0.03] border-white/[0.08] text-[#86868B]'
                    : healthError
                    ? 'bg-rose-950/40 border-rose-800/60 text-rose-300 hover:bg-rose-950/60'
                    : isModelReady
                    ? 'bg-white/[0.03] border-white/[0.12] text-white/90 hover:bg-white/[0.08]'
                    : 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                }`}
                title="Click to view deep learning model specifications and live telemetry"
              >
                {healthLoading ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                    <span className="text-[11px] font-mono">Syncing...</span>
                  </>
                ) : healthError ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span className="text-[11px] font-mono">Backend Offline</span>
                  </>
                ) : isModelReady ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.7)] animate-pulse" />
                    <span className="text-[11px] font-mono font-medium">MobileNetV2 Active</span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span className="text-[11px] font-mono">Standby</span>
                  </>
                )}
                <RefreshCw
                  onClick={(e) => {
                    e.stopPropagation();
                    loadHealth();
                  }}
                  className={`w-3 h-3 text-[#86868B] hover:text-white transition-transform ${
                    healthLoading ? 'animate-spin' : ''
                  }`}
                />
              </button>

              <Link
                to="/inspect"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-[0_0_20px_rgba(41,151,255,0.35)] hover:shadow-[0_0_25px_rgba(41,151,255,0.5)] transition-all duration-300"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Inspection</span>
              </Link>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-full text-[#86868B] hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Animated Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: appleEase }}
              className="lg:hidden border-b border-white/[0.08] bg-black/95 backdrop-blur-2xl px-5 pt-3 pb-6 space-y-2 overflow-hidden shadow-2xl"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-white/[0.12] text-white font-semibold border border-white/[0.15]'
                        : 'text-[#86868B] hover:bg-white/[0.04]'
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsSpecsModalOpen(true);
                  }}
                  className="text-xs text-[#86868B] flex items-center gap-2 hover:text-white"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isModelReady ? 'bg-[#30D158]' : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-mono text-[11px]">
                    {isModelReady ? 'MobileNetV2 Active' : 'Model Standby'}
                  </span>
                </button>

                <Link
                  to="/inspect"
                  className="px-4 py-1.5 rounded-full bg-[#2997FF] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-md"
                >
                  + New Inspection
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ─── Main Content Viewport ─── */}
      <main
        className={
          isFullBleed
            ? 'flex-1 w-full min-h-[calc(100vh-3.5rem)]'
            : 'flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full min-h-[calc(100vh-3.5rem)]'
        }
      >
        <PageErrorBoundary>
          <PageTransition key={location.pathname}>
            <Outlet
              context={{
                health,
                healthLoading,
                healthError,
                loadHealth,
                isSpecsModalOpen,
                setIsSpecsModalOpen,
              }}
            />
          </PageTransition>
        </PageErrorBoundary>
      </main>

      {/* ─── Apple Multi-Column Commercial Footer ─── */}
      <footer className="border-t border-white/[0.06] bg-black/95 py-12 text-xs text-[#86868B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-[#2997FF]/20 border border-[#2997FF]/30 flex items-center justify-center text-white text-xs font-black">
                  AD
                </div>
                <span className="font-bold text-white text-sm">AutoDamage AI</span>
              </div>
              <p className="text-xs text-[#86868B] max-w-sm leading-relaxed">
                Precision vehicle damage severity classification, OpenCV Grad-CAM explainability, and calibrated Indian repair cost forecasting.
              </p>
              <div className="pt-1">
                <Link
                  to="/inspect"
                  className="inline-flex items-center gap-1.5 text-[#2997FF] hover:text-[#5AC8FA] font-semibold text-xs group"
                >
                  <span>Launch Live Inspection</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase font-semibold text-white tracking-wider block">
                Platform
              </span>
              <ul className="space-y-1.5 text-[#86868B]">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/pipeline" className="hover:text-white transition-colors">
                    3-Stage Pipeline
                  </Link>
                </li>
                <li>
                  <Link to="/innovations" className="hover:text-white transition-colors">
                    Key Innovations
                  </Link>
                </li>
                <li>
                  <Link to="/architecture" className="hover:text-white transition-colors">
                    Architecture Blueprint
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase font-semibold text-white tracking-wider block">
                Workspaces
              </span>
              <ul className="space-y-1.5 text-[#86868B]">
                <li>
                  <Link to="/inspect" className="hover:text-white transition-colors">
                    New Inspection
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-white transition-colors">
                    Command Center
                  </Link>
                </li>
                <li>
                  <Link to="/history" className="hover:text-white transition-colors">
                    Inspection History
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase font-semibold text-white tracking-wider block">
                Verified Specs
              </span>
              <ul className="space-y-1.5 text-[11px] font-mono text-[#86868B]/80">
                <li>181+ Indian Catalog</li>
                <li>MobileNetV2 (71.84%)</li>
                <li>R² 0.999 Cost ML</li>
                <li>92+ Automated Tests</li>
                <li>₹0 Intact Guarantee</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#86868B]/70">
            <p>© {new Date().getFullYear()} AutoDamage AI. High-precision automotive intelligence.</p>
            <div className="flex items-center gap-3 font-mono text-[10px]">
              <span>FastAPI Port 8000</span>
              <span>•</span>
              <span>TensorFlow 224×224</span>
              <span>•</span>
              <span>SQLite Persistent</span>
            </div>
          </div>
        </div>
      </footer>

      {/* System Telemetry Specs Modal */}
      <SystemStatusModal
        isOpen={isSpecsModalOpen}
        onClose={() => setIsSpecsModalOpen(false)}
        health={health}
        loading={healthLoading}
        error={healthError}
      />
    </div>
  );
};

export default AppShell;
