import { useState } from 'react';
import { ChevronDown, Info, Layers, Sparkles } from 'lucide-react';
import { REGISTRY_STATS } from './data/loadCompanies';
import { CompanyCard } from './components/CompanyCard';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer';
import { EmptyState } from './components/EmptyState';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { SampleChips } from './components/SampleChips';
import { SearchBar } from './components/SearchBar';
import { useSearchState, PAGE_SIZE } from './hooks/useSearchState';
import type { IndexedCompany } from './types/company';

export function App() {
  const {
    query,
    setQuery,
    filters,
    setStateFilter,
    setStatusFilter,
    setSort,
    clearFilters,
    resetAll,
    hasActiveFilters,
    response,
    visibleCount,
    showMore,
  } = useSearchState();

  const [selectedCompany, setSelectedCompany] = useState<IndexedCompany | null>(null);

  const visibleResults = response.results.slice(0, visibleCount);
  const remainingCount = response.results.length - visibleResults.length;

  const totalMatchesForStatusAll =
    response.statusFacets.Active +
    response.statusFacets.Amalgamated +
    response.statusFacets['Under Liquidation'] +
    response.statusFacets['Strike Off'];

  const isEmptyQuery = response.queryMode === 'empty';
  const showFilterBlocked =
    response.results.length === 0 && response.totalBeforeFilters > 0;
  const showZeroOrInvalid =
    response.results.length === 0 &&
    (response.queryMode === 'invalid' || response.totalBeforeFilters === 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
      <Header onReset={resetAll} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        {/* Search Hero */}
        <section aria-label="Company search controls">
          <div className="mb-4 flex flex-col gap-1 sm:mb-5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Search Indian Companies
            </h1>
            <p className="text-sm text-slate-600">
              Find entities by current name, former name, or CIN — even with abbreviations or typos.
            </p>
          </div>

          <SearchBar
            value={query}
            onChange={setQuery}
            wasTruncated={response.wasTruncated}
            originalLength={response.originalLength}
          />

          {isEmptyQuery && <SampleChips onSelect={setQuery} />}

          {/* Filter controls */}
          <div className="mt-5 border-t border-slate-200/80 pt-4">
            <FilterBar
              filters={filters}
              stateFacets={response.stateFacets}
              statusFacets={response.statusFacets}
              totalMatchesForStatusAll={totalMatchesForStatusAll}
              hasActiveFilters={hasActiveFilters}
              onStateChange={setStateFilter}
              onStatusChange={setStatusFilter}
              onSortChange={setSort}
              onClearFilters={clearFilters}
            />
          </div>
        </section>

        {/* Registry quick stats strip on empty browse state */}
        {isEmptyQuery && !hasActiveFilters && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Total Entities</p>
              <p className="mt-0.5 tabular-nums text-lg font-bold text-slate-900">
                {REGISTRY_STATS.total}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Active</p>
              <p className="mt-0.5 tabular-nums text-lg font-bold text-emerald-700">
                {REGISTRY_STATS.active}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">States Covered</p>
              <p className="mt-0.5 tabular-nums text-lg font-bold text-slate-900">
                {REGISTRY_STATS.states}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Renamed Entities</p>
              <p className="mt-0.5 tabular-nums text-lg font-bold text-slate-900">
                {REGISTRY_STATS.withFormerName}
              </p>
            </div>
          </div>
        )}

        {/* Spelling correction banner */}
        {response.correctionsSummary.length > 0 && response.results.length > 0 && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-600" />
            <span>
              Showing closest spelling matches for{' '}
              {response.correctionsSummary.map((c, idx) => (
                <span key={`${c.from}-${c.to}`}>
                  {idx > 0 && ', '}
                  <strong className="font-semibold text-sky-950">{c.to}</strong>{' '}
                  <span className="text-sky-700">(searched “{c.from}”)</span>
                </span>
              ))}
            </span>
          </div>
        )}

        {/* Twin disambiguation hint banner */}
        {response.hasNearTwins && response.results.length > 1 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
            <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span>
              Similar or identical company names appear in these results. Compare{' '}
              <strong className="font-semibold">CIN</strong>,{' '}
              <strong className="font-semibold">state</strong>,{' '}
              <strong className="font-semibold">incorporation date</strong>, and{' '}
              <strong className="font-semibold">paid-up capital</strong> to identify the exact entity.
            </span>
          </div>
        )}

        {/* Result count summary */}
        {response.results.length > 0 && (
          <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600">
              Showing{' '}
              <span className="tabular-nums font-semibold text-slate-900">
                {visibleResults.length}
              </span>{' '}
              of{' '}
              <span className="tabular-nums font-semibold text-slate-900">
                {response.results.length}
              </span>{' '}
              {response.results.length === 1 ? 'company' : 'companies'}
              {response.sanitizedQuery && (
                <span className="[overflow-wrap:anywhere]">
                  {' '}
                  for “<span className="font-semibold text-slate-900">{response.sanitizedQuery.length > 48 ? `${response.sanitizedQuery.slice(0, 48)}…` : response.sanitizedQuery}</span>”
                </span>
              )}
              {filters.state && <span> in {filters.state}</span>}
              {filters.status && <span> · {filters.status}</span>}
            </p>
            {response.queryMode !== 'empty' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Info className="h-3 w-3" />
                <span>Click any card to decode CIN &amp; compare twins</span>
              </span>
            )}
          </div>
        )}

        {/* Results or Empty States */}
        <section aria-label="Search results" aria-live="polite">
          {showFilterBlocked ? (
            <div className="mt-5">
              <EmptyState
                mode="filter_blocked"
                query={response.sanitizedQuery}
                filters={filters}
                totalBeforeFilters={response.totalBeforeFilters}
                filterBlockedSuggestions={response.filterBlockedSuggestions}
                onClearFilters={clearFilters}
                onSelectState={(st) => {
                  setStatusFilter('');
                  setStateFilter(st);
                }}
                onResetAll={resetAll}
                onSelectSample={setQuery}
              />
            </div>
          ) : showZeroOrInvalid ? (
            <div className="mt-5">
              <EmptyState
                mode={response.queryMode === 'invalid' ? 'invalid' : 'zero_match'}
                query={response.sanitizedQuery}
                filters={filters}
                totalBeforeFilters={response.totalBeforeFilters}
                filterBlockedSuggestions={[]}
                onClearFilters={clearFilters}
                onSelectState={setStateFilter}
                onResetAll={resetAll}
                onSelectSample={setQuery}
              />
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {visibleResults.map((item) => (
                  <CompanyCard
                    key={item.company.companyNumber}
                    item={item}
                    onOpenDetail={(res) => setSelectedCompany(res.company)}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={showMore}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span>
                      Show {Math.min(PAGE_SIZE, remainingCount)} more ({remainingCount} remaining)
                    </span>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-4">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>
            FileSure Company Search · Sample dataset of {REGISTRY_STATS.total} fictional Indian companies
          </span>
          <span className="tabular-nums text-slate-400">
            Client-side index · {response.executionMs.toFixed(1)} ms
          </span>
        </div>
      </footer>

      <CompanyDetailDrawer
        company={selectedCompany}
        onClose={() => setSelectedCompany(null)}
        onSelectCompany={(next) => setSelectedCompany(next)}
      />
    </div>
  );
}
export default App;
