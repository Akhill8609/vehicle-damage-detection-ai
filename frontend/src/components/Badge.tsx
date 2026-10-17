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
    { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    undamaged: {
      label: 'Undamaged',
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />,
    },
    minor: {
      label: 'Minor Severity',
      bg: 'bg-sky-50',
      text: 'text-sky-700',
      border: 'border-sky-200',
      icon: <Info className="w-3.5 h-3.5 text-sky-600" />,
    },
    moderate: {
      label: 'Moderate Severity',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />,
    },
    severe: {
      label: 'Severe Damage',
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      icon: <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />,
    },
  };

  const config = configs[severity] || configs.undamaged;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5 font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${config.bg} ${config.text} ${config.border} ${sizeClasses[size]}`}
    >
      {showIcon && config.icon}
      <span>{config.label}</span>
    </span>
  );
};
