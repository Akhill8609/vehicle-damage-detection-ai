import React from 'react';
import { SeverityClass } from '../types';
import { ShieldCheck, Info, AlertTriangle, AlertOctagon, Wrench } from 'lucide-react';

interface SeverityGridProps {
  onSelectSeverity?: (severity: SeverityClass) => void;
}

export const SeverityGrid: React.FC<SeverityGridProps> = ({ onSelectSeverity }) => {
  const cards: {
    severity: SeverityClass;
    tier: string;
    title: string;
    description: string;
    repairScope: string;
    estRange: string;
    borderAccent: string;
    badgeBg: string;
    icon: React.ReactNode;
  }[] = [
    {
      severity: 'undamaged',
      tier: 'CLASS 0',
      title: 'Undamaged',
      description: 'Factory panel alignment, pristine paint surface, zero detected structural or body deformation.',
      repairScope: 'Safety inspection only; clean vehicle certification.',
      estRange: '₹500 – ₹1,500',
      borderAccent: 'border-emerald-500/30 hover:border-emerald-500/60',
      badgeBg: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
    },
    {
      severity: 'minor',
      tier: 'CLASS 1',
      title: 'Minor Severity',
      description: 'Superficial clear-coat abrasions, light bumper scuffs, surface paint blemishes under 5 cm.',
      repairScope: 'Clear-coat rubbing, buffing, PDR, localized spot refinishing.',
      estRange: '₹3,400 – ₹8,000',
      borderAccent: 'border-sky-500/30 hover:border-sky-500/60',
      badgeBg: 'bg-sky-950/60 text-sky-300 border-sky-500/30',
      icon: <Info className="w-4 h-4 text-sky-400" />,
    },
    {
      severity: 'moderate',
      tier: 'CLASS 2',
      title: 'Moderate Severity',
      description: 'Creased sheet metal, deep bumper detachment, light fixture fracture, multi-panel scratches.',
      repairScope: 'Panel beating, plastic welding, baking booth 2K repainting.',
      estRange: '₹15,000 – ₹31,000',
      borderAccent: 'border-amber-500/30 hover:border-amber-500/60',
      badgeBg: 'bg-amber-950/60 text-amber-300 border-amber-500/30',
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
    },
    {
      severity: 'severe',
      tier: 'CLASS 3',
      title: 'Severe Damage',
      description: 'Crumpled crumple zones, structural chassis deformation, totaled panels, radiator or suspension shock.',
      repairScope: 'Chassis pulling jig, structural replacement, full booth respray.',
      estRange: '₹48,000 – ₹88,000+',
      borderAccent: 'border-rose-500/30 hover:border-rose-500/60',
      badgeBg: 'bg-rose-950/60 text-rose-300 border-rose-500/30',
      icon: <AlertOctagon className="w-4 h-4 text-rose-400" />,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
            Target Severity Classification Tiers
          </h3>
          <p className="text-xs text-white/50">
            Canonical 4-class output taxonomy with algorithmic repair cost benchmarking.
          </p>
        </div>
        <span className="text-[11px] font-mono text-white/70 bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">
          Softmax 4-Class Output
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((c) => (
          <div
            key={c.severity}
            onClick={() => onSelectSeverity && onSelectSeverity(c.severity)}
            className={`surface-card rounded-2xl p-5 border ${c.borderAccent} bg-[#121924] hover:bg-[#151e2b] transition-all cursor-pointer flex flex-col justify-between group shadow-card`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${c.badgeBg}`}>
                  {c.tier}
                </span>
                <div className="p-1.5 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                  {c.icon}
                </div>
              </div>

              <h4 className="text-sm font-bold text-white mb-1.5">{c.title}</h4>
              <p className="text-xs text-white/60 leading-relaxed min-h-[2.75rem] mb-3">
                {c.description}
              </p>
            </div>

            <div className="pt-3 border-t border-white/5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/40">Indicative Outlay:</span>
                <span className="font-semibold text-white font-mono tabular-nums">{c.estRange}</span>
              </div>
              <div className="text-[11px] text-white/50 flex items-center gap-1.5 line-clamp-1">
                <Wrench className="w-3 h-3 text-white/30 shrink-0" />
                <span className="truncate">{c.repairScope}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SeverityGrid;
