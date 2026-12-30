import { ArrowUpDown, MapPin, RotateCcw, X } from 'lucide-react';
import { ALL_STATES, ALL_STATUSES } from '../data/loadCompanies';
import type {
  CompanyStatus,
  FacetOption,
  SearchFilters,
  SortOption,
} from '../types/company';

interface FilterBarProps {
  filters: SearchFilters;
  stateFacets: FacetOption[];
  statusFacets: Record<CompanyStatus, number>;
  totalMatchesForStatusAll: number;
  hasActiveFilters: boolean;
  onStateChange: (state: string) => void;
  onStatusChange: (status: '' | CompanyStatus) => void;
  onSortChange: (sort: SortOption) => void;
  onClearFilters: () => void;
}

const STATUS_DOT_COLOR: Record<CompanyStatus, string> = {
  Active: 'bg-emerald-500',
  Amalgamated: 'bg-blue-500',
  'Under Liquidation': 'bg-amber-500',
  'Strike Off': 'bg-rose-500',
};

const SORT_LABELS: Record<SortOption, string> = {
  relevance: 'Relevance',
  newest: 'Newest incorporated',
  oldest: 'Oldest incorporated',
  capital_desc: 'Highest capital',
  capital_asc: 'Lowest capital',
};

export function FilterBar({
  filters,
  stateFacets,
  statusFacets,
  totalMatchesForStatusAll,
  hasActiveFilters,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
}: FilterBarProps) {
  const facetCountByState = new Map(stateFacets.map((f) => [f.value, f.count]));

  return (
    <div className="space-y-3">
      {/* Row 1: Status filter pills (horizontally scrollable on small phones) */}
      <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <button
          type="button"
          onClick={() => onStatusChange('')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            filters.status === ''
              ? 'border-[#0F172A] bg-[#0F172A] text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <span>All statuses</span>
          <span
            className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
              filters.status === '' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {totalMatchesForStatusAll}
          </span>
        </button>

        {ALL_STATUSES.map((status) => {
          const count = statusFacets[status];
          const isSelected = filters.status === status;
          const isZero = count === 0 && !isSelected;

          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusChange(isSelected ? '' : status)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSelected
                  ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E3A8A] ring-1 ring-[#1D4ED8]/20'
                  : isZero
                    ? 'border-slate-200/70 bg-slate-50 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_COLOR[status]} ${
                  isZero ? 'opacity-40' : ''
                }`}
                aria-hidden="true"
              />
              <span>{status}</span>
              <span
                className={`tabular-nums text-[11px] ${
                  isSelected
                    ? 'font-semibold text-[#1D4ED8]'
                    : isZero
                      ? 'text-slate-400'
                      : 'text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row 2: State dropdown + Sort dropdown + Clear */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[190px] flex-1 sm:max-w-[240px]">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            value={filters.state}
            onChange={(e) => onStateChange(e.target.value)}
            aria-label="Filter by state"
            className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-8.5 pr-8 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All states ({ALL_STATES.length})</option>
            {ALL_STATES.map((st) => {
              const count = facetCountByState.get(st) ?? 0;
              return (
                <option key={st} value={st}>
                  {st} ({count})
                </option>
              );
            })}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
            ▾
          </span>
        </div>

        <div className="relative min-w-[170px] sm:ml-auto">
          <ArrowUpDown
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            value={filters.sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort results"
            className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-8.5 pr-8 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
              <option key={opt} value={opt}>
                Sort: {SORT_LABELS[opt]}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
            ▾
          </span>
        </div>
      </div>

      {/* Active filter chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {filters.state && (
            <button
              type="button"
              onClick={() => onStateChange('')}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1E3A8A] transition-colors hover:bg-blue-100"
            >
              <span>State: {filters.state}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {filters.status && (
            <button
              type="button"
              onClick={() => onStatusChange('')}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1E3A8A] transition-colors hover:bg-blue-100"
            >
              <span>Status: {filters.status}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 px-1.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
