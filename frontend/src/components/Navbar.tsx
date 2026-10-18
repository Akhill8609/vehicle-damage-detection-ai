import React, { useState } from 'react';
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
} from 'lucide-react';
import { ActiveTab, BackendHealth } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  health: BackendHealth | null;
  healthLoading: boolean;
  healthError: string | null;
  onRefreshHealth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  health,
  healthLoading,
  healthError,
  onRefreshHealth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Command Center', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'new-inspection', label: 'New Inspection', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'cost-comparison', label: 'Repair Economics', icon: <Calculator className="w-4 h-4" /> },
    { id: 'history', label: 'Audit Registry', icon: <History className="w-4 h-4" /> },
    { id: 'system-specs', label: 'Architecture & Model', icon: <Cpu className="w-4 h-4" /> },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const isModelReady = health?.model?.is_ready === true;

  return (
    <header className="sticky top-0 z-50 bg-[#0d1219]/90 backdrop-blur-md border-b border-white/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-2.5 text-left focus:outline-none group"
            >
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
                <p className="text-[11px] text-white/50 hidden sm:block font-normal">
                  Severity Detection & Cost Estimation
                </p>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-cobalt-600 text-white font-semibold shadow-sm'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className={isActive ? 'text-white' : 'text-white/40'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Utility Actions & Health Status */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Live Model Status Pill */}
            <div
              className={`flex items-center gap-2 px-2.5 py-1 rounded-full text-xs border font-mono transition-colors ${
                healthLoading
                  ? 'bg-white/5 border-white/10 text-white/60'
                  : healthError
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                  : isModelReady
                  ? 'bg-white/5 border-white/15 text-white/80'
                  : 'bg-amber-950/30 border-amber-500/30 text-amber-300'
              }`}
            >
              {healthLoading ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-pulse" />
                  <span className="font-sans text-[11px]">Connecting...</span>
                </>
              ) : healthError ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                  <span className="font-sans text-[11px]">Backend Offline</span>
                </>
              ) : isModelReady ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  <span className="font-sans text-[11px] text-white font-medium">MobileNetV2</span>
                  <span className="text-[10px] text-white/40">v{health?.api_version || '1.0'}</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span className="font-sans text-[11px]">Weights Standby</span>
                </>
              )}

              <button
                onClick={onRefreshHealth}
                title="Refresh Health Status"
                className="ml-1 p-0.5 text-white/40 hover:text-white rounded focus:outline-none transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${healthLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Prominent Action Button */}
            <button
              onClick={() => handleNavClick('new-inspection')}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-cobalt-600 hover:bg-cobalt-500 text-white text-xs font-semibold shadow-lg shadow-cobalt-600/20 transition-all active:scale-98"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Inspection</span>
            </button>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0d1219] px-4 pt-3 pb-5 space-y-1.5 shadow-2xl">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-cobalt-600 text-white font-semibold'
                  : 'text-white/70 hover:bg-white/5'
              }`}
            >
              <span className={activeTab === item.id ? 'text-white' : 'text-white/40'}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}

          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <div className="text-xs text-white/60 flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isModelReady ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className="font-mono text-[11px]">
                {isModelReady ? 'MobileNetV2 Active' : 'Model Standby'}
              </span>
            </div>
            <button
              onClick={() => handleNavClick('new-inspection')}
              className="px-3.5 py-1.5 rounded-xl bg-cobalt-600 text-white text-xs font-semibold"
            >
              + New Inspection
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
