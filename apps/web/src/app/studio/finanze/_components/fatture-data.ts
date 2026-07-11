'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api-client';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';

export interface SupplierOption {
  id: string;
  company: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface FattureData {
  invoices: InvoiceResponseDto[];
  total: number;
  page: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  setPage: (p: number) => void;
  reload: () => Promise<void>;
  suppliers: SupplierOption[];
}

export function useFatture(buildingId: string): FattureData {
  const [invoices, setInvoices] = useState<InvoiceResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);

  const load = useCallback(async () => {
    if (!buildingId) {
      setInvoices([]);
      setTotal(0);
      setTotalPages(1);
      return;
    }
    try {
      const r = await api<PaginatedResponse<InvoiceResponseDto>>(
        `/invoices?buildingId=${buildingId}&page=${String(page)}&limit=20`,
      );
      setInvoices(r.data);
      setTotal(r.meta.total);
      setTotalPages(r.meta.totalPages);
    } catch {}
  }, [buildingId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api<PaginatedResponse<SupplierOption>>(`/suppliers?limit=200`)
      .then((r) => {
        setSuppliers(r.data);
      })
      .catch(() => {});
  }, []);

  return {
    invoices,
    total,
    page,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
    setPage,
    reload: load,
    suppliers,
  };
}
