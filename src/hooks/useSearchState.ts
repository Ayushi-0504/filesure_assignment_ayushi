import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL_COMPANIES, ALL_STATES, ALL_STATUSES } from '../data/loadCompanies';
import { searchCompanies } from '../lib/searchEngine';
import type { CompanyStatus, SearchFilters, SortOption } from '../types/company';

const VALID_SORTS = new Set<SortOption>([
  'relevance',
  'newest',
  'oldest',
  'capital_desc',
  'capital_asc',
]);

function readInitialFromUrl(): { query: string; filters: SearchFilters } {
  if (typeof window === 'undefined') {
    return { query: '', filters: { state: '', status: '', sort: 'relevance' } };
  }
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') ?? '';
  const stateParam = params.get('state') ?? '';
  const state = ALL_STATES.includes(stateParam) ? stateParam : '';
  const statusParam = params.get('status') as CompanyStatus;
  const status: '' | CompanyStatus = ALL_STATUSES.includes(statusParam) ? statusParam : '';
  const sortParam = params.get('sort') as SortOption;
  const sort: SortOption = VALID_SORTS.has(sortParam) ? sortParam : 'relevance';

  return { query, filters: { state, status, sort } };
}

export const PAGE_SIZE = 20;

export function useSearchState() {
  const initial = useMemo(() => readInitialFromUrl(), []);
  const [query, setQuery] = useState<string>(initial.query);
  const [filters, setFilters] = useState<SearchFilters>(initial.filters);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  // Sync state to URL query parameters (shareable links & refresh-safe)
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim().length > 0) params.set('q', query);
    if (filters.state) params.set('state', filters.state);
    if (filters.status) params.set('status', filters.status);
    if (filters.sort !== 'relevance') params.set('sort', filters.sort);

    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [query, filters]);

  // Reset pagination whenever query or filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, filters.state, filters.status, filters.sort]);

  const response = useMemo(
    () => searchCompanies(ALL_COMPANIES, query, filters),
    [query, filters]
  );

  const setStateFilter = useCallback((state: string) => {
    setFilters((prev) => ({ ...prev, state }));
  }, []);

  const setStatusFilter = useCallback((status: '' | CompanyStatus) => {
    setFilters((prev) => ({ ...prev, status }));
  }, []);

  const setSort = useCallback((sort: SortOption) => {
    setFilters((prev) => ({ ...prev, sort }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({ ...prev, state: '', status: '' }));
  }, []);

  const resetAll = useCallback(() => {
    setQuery('');
    setFilters({ state: '', status: '', sort: 'relevance' });
  }, []);

  const showMore = useCallback(() => {
    setVisibleCount((prev) => prev + PAGE_SIZE);
  }, []);

  const hasActiveFilters = Boolean(filters.state || filters.status);

  return {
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
  };
}
