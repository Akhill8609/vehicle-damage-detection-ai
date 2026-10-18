import React from 'react';
import { SeverityClass } from '../types';
import { ShieldCheck, Info, AlertTriangle, AlertOctagon } from 'lucide-react';

interface SeverityBadgeProps {
  severity: SeverityClass;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  size = 'md',
  showIcon = true,
}) => {
  const configs: Record<
    SeverityClass,
    { label: string; code: string; bg: string; text: string; border: string; dot: string; icon: React.ReactNode }
  > = {
    undamaged: {
      label: 'Undamaged',
      code: 'TIER 0',
      bg: 'bg-emerald-950/60',
      text: 'text-emerald-300',
      border: 'border-emerald-500/30',
      dot: 'bg-emerald-400',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    },
    minor: {
      label: 'Minor Damage',
      code: 'TIER 1',
      bg: 'bg-sky-950/60',
      text: 'text-sky-300',
      border: 'border-sky-500/30',
      dot: 'bg-sky-400',
      icon: <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
    },
    moderate: {
      label: 'Moderate Severity',
      code: 'TIER 2',
      bg: 'bg-amber-950/60',
      text: 'text-amber-300',
      border: 'border-amber-500/30',
      dot: 'bg-amber-400',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
    },
    severe: {
      label: 'Severe Impact',
      code: 'TIER 3',
      bg: 'bg-rose-950/60',
      text: 'text-rose-300',
      border: 'border-rose-500/30',
      dot: 'bg-rose-400',
      icon: <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
    },
  };

  const config = configs[severity] || configs.undamaged;

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 font-medium tracking-tight font-mono',
    md: 'text-xs px-2.5 py-1 font-medium font-mono',
    lg: 'text-xs sm:text-sm px-3.5 py-1.5 font-semibold font-mono',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border shadow-sm ${config.bg} ${config.text} ${config.border} ${sizeClasses[size]}`}
    >
      {showIcon ? (
        config.icon
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full ${config.dot} animate-pulse`} />
      )}
      <span>{config.label}</span>
    </span>
  );
};
