import React from 'react';

export type BadgeVariant = 'navy' | 'sky' | 'turquoise' | 'amber' | 'red' | 'slate';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  navy: 'bg-[#173B63]/10 text-[#173B63] border-[#173B63]/20',
  sky: 'bg-[#EAF5FF] text-[#173B63] border-[#4A9FE8]/30',
  turquoise: 'bg-[#20A89A]/12 text-[#147A70] border-[#20A89A]/30',
  amber: 'bg-[#F2B84B]/18 text-[#9A6708] border-[#F2B84B]/40',
  red: 'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const Badge: React.FC<{
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}> = ({ variant = 'slate', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
  >
    {children}
  </span>
);
