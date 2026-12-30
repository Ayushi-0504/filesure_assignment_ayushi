import type { CompanyStatus } from '../types/company';

const STATUS_STYLES: Record<
  CompanyStatus,
  { bg: string; text: string; ring: string; dot: string }
> = {
  Active: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    ring: 'ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  Amalgamated: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    ring: 'ring-blue-600/20',
    dot: 'bg-blue-500',
  },
  'Under Liquidation': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    ring: 'ring-amber-600/25',
    dot: 'bg-amber-500',
  },
  'Strike Off': {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    ring: 'ring-rose-600/20',
    dot: 'bg-rose-500',
  },
};

interface StatusBadgeProps {
  status: CompanyStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.bg} ${s.text} ${s.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
