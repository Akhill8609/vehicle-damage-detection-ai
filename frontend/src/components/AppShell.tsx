import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Menu,
  X,
  PlusCircle,
  BarChart3,
  History,
  Calculator,
  Cpu,
  RefreshCw,
  Layers,
  Globe,
} from 'lucide-react';
import { BackendHealth } from '../types';
import { fetchBackendHealth } from '../api';
import { SystemStatusModal } from './SystemStatusModal';

const navItems = [
  { to: '/dashboard', label: 'Command Center', icon: BarChart3, end: true },
  { to: '/inspection/new', label: 'New Inspection', icon: PlusCircle, end: false },
  { to: '/costs', label: 'Repair Economics', icon: Calculator, end: false },
  { to: '/history', label: 'Audit Registry', icon: History, end: false },
  { to: '/model', label: 'Architecture', icon: Cpu, end: false },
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

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isModelReady = health?.model?.is_ready === true;

  return (
    <div className="min-h-screen bg-graphite text-white flex flex-col font-sans selection:bg-cobalt-600 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#0d1219]/90 backdrop-blur-md border-b border-white/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="h-8 w-8 rounded-lg bg-cobalt-600 border border-cobalt-500 flex items-center justify-center text-white shadow-subtle group-hover:bg-cobalt-500 transition-colors">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-white group-hover:text-cobalt-300 transition-colors">
                    AutoDamage AI
                  </span>
                  <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-white/10 text-white/70 border border-white/15 hidden sm:inline">
                    PBL
                  </span>
                </div>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-white/10 text-white font-semibold border border-white/15 shadow-subtle'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Right Controls */}
            <div className="hidden lg:flex items-center gap-2.5">
              {/* Model Status Pill */}
              <button
                onClick={() => setIsSpecsModalOpen(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                  healthLoading
                    ? 'bg-white/5 border-white/10 text-white/60'
                    : healthError
                    ? 'bg-rose-950/50 border-rose-800 text-rose-300'
                    : isModelReady
                    ? 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
                    : 'bg-amber-950/50 border-amber-800 text-amber-300'
                }`}
                title="Click to view deep learning model specifications"
              >
                {healthLoading ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                    <span className="text-[11px] font-mono">Connecting...</span>
                  </>
                ) : healthError ? (
                  <>
                    <AlertCircle className="w-3 h-3 text-rose-400" />
                    <span className="text-[11px] font-mono">Backend Offline</span>
                  </>
                ) : isModelReady ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
                  className={`w-3 h-3 text-white/40 hover:text-white ml-0.5 ${
                    healthLoading ? 'animate-spin' : ''
                  }`}
                />
              </button>

              <Link
                to="/"
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-white/70 hover:text-white hover:bg-white/5 text-xs font-medium transition-colors"
                title="Return to Public Homepage"
              >
                <Globe className="w-3.5 h-3.5 text-white/40" />
                <span>Public Site</span>
              </Link>

              <Link
                to="/inspection/new"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/25 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Inspection</span>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center gap-2">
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
          <div className="md:hidden border-t border-white/10 bg-[#0d1219] px-4 pt-3 pb-5 space-y-1.5 shadow-2xl">
            <Link
              to="/"
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-white/70 hover:bg-white/5 transition-colors"
            >
              <Globe className="w-4 h-4 text-white/40" />
              <span>Public Homepage</span>
            </Link>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-white/60 hover:bg-white/5'
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            ))}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <div className="text-xs text-white/50 flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isModelReady ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="font-mono text-[11px]">
                  {isModelReady ? 'MobileNetV2 Active' : 'Model Standby'}
                </span>
              </div>
              <Link
                to="/inspection/new"
                className="px-3 py-1.5 rounded-lg bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold"
              >
                + New Inspection
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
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
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#080c14] py-6 mt-12 text-xs text-white/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-white/50">
            AutoDamage AI — Automated Vehicle Damage Severity Detection & Repair Cost Benchmarking
          </p>
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-white/30">
            <span>MobileNetV2 (224×224 RGB)</span>
            <span>•</span>
            <span>FastAPI</span>
            <span>•</span>
            <span>SQLite</span>
            <span>•</span>
            <span>ReportLab</span>
          </div>
        </div>
      </footer>

      {/* System Modal */}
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
