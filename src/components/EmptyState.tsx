import { FilterX, SearchX, SlidersHorizontal } from 'lucide-react';
import type { FacetOption, SearchFilters } from '../types/company';
import { SampleChips } from './SampleChips';

interface EmptyStateProps {
  mode: 'invalid' | 'filter_blocked' | 'zero_match';
  query: string;
  filters: SearchFilters;
  totalBeforeFilters: number;
  filterBlockedSuggestions: FacetOption[];
  onClearFilters: () => void;
  onSelectState: (state: string) => void;
  onResetAll: () => void;
  onSelectSample: (query: string) => void;
}

export function EmptyState({
  mode,
  query,
  filters,
  totalBeforeFilters,
  filterBlockedSuggestions,
  onClearFilters,
  onSelectState,
  onResetAll,
  onSelectSample,
}: EmptyStateProps) {
  const displayQuery = query.length > 60 ? `${query.slice(0, 60)}…` : query;

  if (mode === 'filter_blocked') {
    const activeParts = [
      filters.state ? filters.state : null,
      filters.status ? filters.status : null,
    ].filter(Boolean);

    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center sm:px-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <FilterX className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          {totalBeforeFilters} {totalBeforeFilters === 1 ? 'company matches' : 'companies match'}{' '}
          {query ? `“${displayQuery}”` : 'your search'}, but none match your filters
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Active filter{activeParts.length > 1 ? 's' : ''}:{' '}
          <strong className="font-medium text-slate-700">{activeParts.join(' · ')}</strong>.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Show all {totalBeforeFilters} matches</span>
          </button>
        </div>

        {filterBlockedSuggestions.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-xs font-medium text-slate-500">
              Matches exist in these states (clearing status if needed):
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
              {filterBlockedSuggestions.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => onSelectState(s.value)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8]"
                >
                  <span>{s.value}</span>
                  <span className="tabular-nums text-slate-400">({s.count})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center sm:px-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <SearchX className="h-6 w-6" />
      </div>
      <h2 className="mt-4 [overflow-wrap:anywhere] text-base font-semibold text-slate-900">
        {mode === 'invalid'
          ? 'No searchable letters or numbers found'
          : `No companies matched “${displayQuery}”`}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
        We checked current names, former names, and CIN numbers across all 600 companies.
      </p>

      <div className="mx-auto mt-5 max-w-md rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-left text-xs text-slate-600">
        <p className="font-semibold text-slate-700">What to try next:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>Search with fewer words — e.g. just the brand or sector name.</li>
          <li>Try a former name (e.g. <span className="font-medium">Harbourly Electricals</span>).</li>
          <li>Paste a full 21-character CIN or the last 6 digits (e.g. <span className="font-mono">100685</span>).</li>
        </ul>
      </div>

      <div className="mt-5 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Reset search &amp; browse all 600 companies
        </button>
        <div className="pt-1">
          <SampleChips onSelect={onSelectSample} compact />
        </div>
      </div>
    </div>
  );
}
