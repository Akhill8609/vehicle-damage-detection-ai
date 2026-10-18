import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgColor?: string;
  badge?: {
    text: string;
    variant: 'neutral' | 'success' | 'warning' | 'info';
  };
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = 'bg-white/10 text-white border border-white/15',
  badge,
}) => {
  const badgeColors = {
    neutral: 'bg-white/10 text-white/80 border-white/15',
    success: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-950/60 text-amber-300 border-amber-500/30',
    info: 'bg-cobalt-950/60 text-cobalt-300 border-cobalt-500/30',
  };

  return (
    <div className="surface-card rounded-2xl p-5 border border-white/10 bg-[#121924] hover:border-cobalt-500/40 hover:bg-[#151e2b] transition-all flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
            {title}
          </span>
          <div className={`p-2 rounded-xl ${iconBgColor} shrink-0`}>{icon}</div>
        </div>

        <div className="flex items-baseline gap-2">
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight tabular-nums font-mono">
            {value}
          </h3>
          {badge && (
            <span
              className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${
                badgeColors[badge.variant]
              }`}
            >
              {badge.text}
            </span>
          )}
        </div>
      </div>

      {subtitle && (
        <p className="text-xs text-white/50 mt-2.5 pt-2.5 border-t border-white/5 leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default StatsCard;
