import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'sky' | 'turquoise' | 'amber' | 'red';
  onClick?: () => void;
}

const TONE_MAP = {
  navy: {
    iconBg: 'bg-[#173B63]/10 text-[#173B63]',
    accent: 'border-l-[#173B63]',
  },
  sky: {
    iconBg: 'bg-[#EAF5FF] text-[#4A9FE8]',
    accent: 'border-l-[#4A9FE8]',
  },
  turquoise: {
    iconBg: 'bg-[#20A89A]/15 text-[#20A89A]',
    accent: 'border-l-[#20A89A]',
  },
  amber: {
    iconBg: 'bg-[#F2B84B]/20 text-[#B87D14]',
    accent: 'border-l-[#F2B84B]',
  },
  red: {
    iconBg: 'bg-red-50 text-red-600',
    accent: 'border-l-red-500',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'navy',
  onClick,
}) => {
  const styles = TONE_MAP[tone];
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full rounded-xl border border-slate-200/80 border-l-4 ${styles.accent} bg-white p-4 text-left shadow-sm transition ${
        onClick ? 'cursor-pointer hover:border-slate-300 hover:shadow-md' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-[#173B63] sm:text-2xl">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        <div className={`shrink-0 rounded-lg p-2.5 ${styles.iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Comp>
  );
};
