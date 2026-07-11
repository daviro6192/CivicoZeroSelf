'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api-client';

import { useDebouncedValue } from './use-debounced-value';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

type FilterValue = string | number | boolean | undefined;
type Filters = Record<string, FilterValue>;

interface UsePaginatedQueryOptions<TFilters extends Filters> {
  endpoint: string;
  initialFilters?: TFilters;
  initialLimit?: number;
  errorMessage?: string;
}

interface UsePaginatedQueryReturn<T, TFilters extends Filters> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  loading: boolean;
  search: string;
  filters: TFilters;
  setSearch: (s: string) => void;
  setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void;
  setPage: (p: number) => void;
  setLimit: (l: number) => void;
  reload: () => Promise<void>;
}

function buildQueryString(params: Record<string, FilterValue>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === 'all') {
      continue;
    }
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export function usePaginatedQuery<T, TFilters extends Filters = Filters>(
  options: UsePaginatedQueryOptions<TFilters>,
): UsePaginatedQueryReturn<T, TFilters> {
  const { endpoint, initialFilters, initialLimit = 20, errorMessage = 'Errore nel caricamento dei dati' } = options;

  const [data, setData] = useState<T[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: initialLimit,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearchState] = useState('');
  const [filters, setFilters] = useState((initialFilters ?? {}) as TFilters);
  const [page, setPageState] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);

  const debouncedSearch = useDebouncedValue(search, 300);
  const errorMessageRef = useRef(errorMessage);
  errorMessageRef.current = errorMessage;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, FilterValue> = { page, limit, ...filters };
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      const res = await api<PaginatedResponse<T>>(`${endpoint}${buildQueryString(params)}`);
      setData(res.data);
      setMeta(res.meta);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, limit, debouncedSearch, filters]);

  useEffect(() => {
    void load();
  }, [load]);

  const setSearch = useCallback((s: string) => {
    setSearchState(s);
    setPageState(1);
  }, []);

  const setFilter = useCallback(<K extends keyof TFilters>(key: K, value: TFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPageState(1);
  }, []);

  const setPage = useCallback((p: number) => {
    setPageState(p);
  }, []);

  const setLimit = useCallback((l: number) => {
    setLimitState(l);
    setPageState(1);
  }, []);

  return {
    data,
    total: meta.total,
    page: meta.page,
    limit: meta.limit,
    totalPages: meta.totalPages,
    hasNext: meta.hasNext,
    hasPrev: meta.hasPrev,
    loading,
    search,
    filters,
    setSearch,
    setFilter,
    setPage,
    setLimit,
    reload: load,
  };
}
