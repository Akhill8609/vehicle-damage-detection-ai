import React, { useState } from 'react';
import {
  Car,
  AlertCircle,
  Menu,
  X,
  PlusCircle,
  BarChart3,
  History,
  Calculator,
  Cpu,
  RefreshCw,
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
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'new-inspection', label: 'New Inspection', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'cost-comparison', label: 'Cost Estimator', icon: <Calculator className="w-4 h-4" /> },
    { id: 'history', label: 'Inspection History', icon: <History className="w-4 h-4" /> },
    { id: 'system-specs', label: 'Model & Architecture', icon: <Cpu className="w-4 h-4" /> },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const isModelReady = health?.model?.is_ready === true;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 text-left focus:outline-none group"
            >
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-electric-700 via-electric-600 to-electric-500 flex items-center justify-center shadow-md shadow-electric-600/20 group-hover:scale-105 transition-transform">
                <Car className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-navy-950 tracking-tight group-hover:text-electric-600 transition-colors">
                    AutoDamage AI
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    IEEE PBL
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Severity Detection & Comparative Repair Estimator
                </p>
              </div>
            </button>
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-electric-50 text-electric-700 border border-electric-200/80 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100/80'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status Pill & CTA */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Live Model Status Pill */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                healthLoading
                  ? 'bg-slate-50 border-slate-200 text-slate-600'
                  : healthError
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : isModelReady
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {healthLoading ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
                  <span>Checking API...</span>
                </>
              ) : healthError ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>API Offline</span>
                </>
              ) : isModelReady ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-medium">Model Ready</span>
                  <span className="text-[11px] text-emerald-600">v{health?.api_version}</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Weights Pending</span>
                </>
              )}

              <button
                onClick={onRefreshHealth}
                title="Refresh Health Status"
                className="ml-1 p-0.5 text-slate-400 hover:text-navy-900 rounded focus:outline-none"
              >
                <RefreshCw className={`w-3 h-3 ${healthLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Prominent Action Button */}
            <button
              onClick={() => handleNavClick('new-inspection')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold shadow-sm hover:shadow-md transition-all active:scale-98"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Inspection</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-2 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-electric-50 text-electric-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isModelReady ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <span>{isModelReady ? 'Inference Engine Active' : 'Model Pending'}</span>
            </div>
            <button
              onClick={() => handleNavClick('new-inspection')}
              className="px-3 py-1.5 rounded-lg bg-electric-600 text-white text-xs font-semibold"
            >
              + New Inspection
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
