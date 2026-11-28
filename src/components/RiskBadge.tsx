import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../types/medication';

interface RiskBadgeProps {
  level: RiskLevel;
  label?: string;
  size?: 'sm' | 'md';
}

const STYLES: Record<
  RiskLevel,
  { bg: string; text: string; border: string; defaultLabel: string }
> = {
  red: {
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#B91C1C]',
    border: 'border-[#FECACA]',
    defaultLabel: '高危禁联',
  },
  amber: {
    bg: 'bg-[#FFFBEB]',
    text: 'text-[#B45309]',
    border: 'border-[#FDE68A]',
    defaultLabel: '注意 / 忌口',
  },
  green: {
    bg: 'bg-[#ECFDF5]',
    text: 'text-[#047857]',
    border: 'border-[#A7F3D0]',
    defaultLabel: '暂未见冲突',
  },
};

export function RiskBadge({ level, label, size = 'sm' }: RiskBadgeProps) {
  const st = STYLES[level];
  const Icon =
    level === 'red' ? ShieldAlert : level === 'amber' ? AlertTriangle : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap ${st.bg} ${st.text} ${st.border} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      }`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span>{label ?? st.defaultLabel}</span>
    </span>
  );
}
