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
    accentBorder: string;
    badgeBg: string;
    badgeText: string;
    icon: React.ReactNode;
  }[] = [
    {
      severity: 'undamaged',
      tier: 'Class 0',
      title: 'Undamaged',
      description: 'Pristine bodywork, OEM factory panel alignment, zero structural deformation.',
      repairScope: 'Safety inspection only; clean vehicle certification.',
      estRange: '₹500 – ₹1,500',
      accentBorder: 'hover:border-emerald-300',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'text-emerald-700',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
    },
    {
      severity: 'minor',
      tier: 'Class 1',
      title: 'Minor Severity',
      description: 'Surface clear-coat scratches, small bumper scuffs, light surface dings under 5 cm.',
      repairScope: 'Clear-coat rubbing, buffing, PDR (paintless dent removal), spot blending.',
      estRange: '₹3,400 – ₹8,000',
      accentBorder: 'hover:border-sky-300',
      badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
      badgeText: 'text-sky-700',
      icon: <Info className="w-5 h-5 text-sky-600" />,
    },
    {
      severity: 'moderate',
      tier: 'Class 2',
      title: 'Moderate Severity',
      description: 'Deep crease panel dents, bumper detachment, light fixture fracture, body creases.',
      repairScope: 'Panel beating, plastic welding, baking booth 2K repainting, bracket realignment.',
      estRange: '₹15,000 – ₹31,000',
      accentBorder: 'hover:border-amber-300',
      badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
      badgeText: 'text-amber-800',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
    },
    {
      severity: 'severe',
      tier: 'Class 3',
      title: 'Severe Damage',
      description: 'Crumpled impact zones, chassis deformation, totaled panels, radiator/suspension damage.',
      repairScope: 'Chassis pulling jig, structural panel replacement, full respray, mechanical inspection.',
      estRange: '₹48,000 – ₹88,000+',
      accentBorder: 'hover:border-rose-300',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      badgeText: 'text-rose-700',
      icon: <AlertOctagon className="w-5 h-5 text-rose-600" />,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-navy-950 tracking-tight flex items-center gap-2">
            Target Severity Classification Tiers
          </h3>
          <p className="text-xs text-slate-500">
            Canonical 4-class output taxonomy with IEEE PBL repair cost benchmarking.
          </p>
        </div>
        <span className="text-xs text-slate-400 font-mono">MobileNetV2 Softmax</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.severity}
            onClick={() => onSelectSeverity && onSelectSeverity(c.severity)}
            className={`surface-card rounded-2xl p-5 ${c.accentBorder} transition-all cursor-pointer group flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${c.badgeBg}`}>
                  {c.tier}
                </span>
                <div className="p-2 rounded-xl bg-slate-50 group-hover:scale-110 transition-transform">
                  {c.icon}
                </div>
              </div>

              <h4 className="text-base font-bold text-navy-950 mb-1.5">{c.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed min-h-[3rem] mb-3">
                {c.description}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Est. Repair Range:</span>
                <span className="font-bold text-navy-950 font-mono">{c.estRange}</span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 line-clamp-1">
                <Wrench className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{c.repairScope}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
