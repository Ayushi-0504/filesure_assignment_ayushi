import { ShieldCheck } from 'lucide-react';
import { REGISTRY_STATS } from '../data/loadCompanies';

interface HeaderProps {
  onReset: () => void;
}

export function Header({ onReset }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#0F172A] via-[#1D4ED8] to-[#0EA5E9]" />
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onReset}
          className="group flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-md"
          aria-label="FileSure Company Search Home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white shadow-xs transition-colors group-hover:bg-[#1D4ED8]">
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-[17px] font-bold tracking-tight text-slate-900">
              File<span className="text-[#1D4ED8]">Sure</span>
            </span>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              Company Registry Search
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>{REGISTRY_STATS.total} sample companies</span>
          </span>
        </div>
      </div>
    </header>
  );
}
