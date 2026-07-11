'use client';

import { type ReactElement, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { api } from '@/lib/api-client';
import type { GlobalSearchResultDto } from '@civicozero/shared';
import {
  BuildingsGroup,
  TicketsGroup,
  CondominiGroup,
  AssembliesGroup,
  SuppliersGroup,
  MaintenancesGroup,
  DocumentsGroup,
} from '@/components/shared/global-search-groups';

const EMPTY: GlobalSearchResultDto = {
  buildings: [],
  tickets: [],
  condomini: [],
  assemblies: [],
  suppliers: [],
  maintenances: [],
  documents: [],
};

function useDebouncedSearch(q: string): GlobalSearchResultDto {
  const [results, setResults] = useState(EMPTY);

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setResults(EMPTY);
      return;
    }

    let cancelled = false;
    const handle = setTimeout((): void => {
      void api<GlobalSearchResultDto>(`/search?q=${encodeURIComponent(trimmed)}`)
        .then((data): void => {
          if (!cancelled) {
            setResults(data);
          }
        })
        .catch((): void => {
          if (!cancelled) {
            setResults(EMPTY);
          }
        });
    }, 300);

    return (): void => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [q]);

  return results;
}

function useClickOutside(onOutside: () => void): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect((): (() => void) => {
    function handler(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onOutside();
      }
    }
    window.addEventListener('mousedown', handler);
    return (): void => {
      window.removeEventListener('mousedown', handler);
    };
  }, [onOutside]);
  return ref;
}

function totalHitsOf(r: GlobalSearchResultDto): number {
  return (
    r.buildings.length +
    r.tickets.length +
    r.condomini.length +
    r.assemblies.length +
    r.suppliers.length +
    r.maintenances.length +
    r.documents.length
  );
}

export function GlobalSearch({ autoFocus = false }: { autoFocus?: boolean } = {}): ReactElement {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const results = useDebouncedSearch(q);
  const containerRef = useClickOutside((): void => {
    setOpen(false);
  });

  const navigate = (path: string): void => {
    setOpen(false);
    setQ('');
    router.push(path);
  };

  const totalHits = totalHitsOf(results);
  const showDropdown = open && q.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative w-full max-w-xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <input
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e): void => {
            setQ(e.target.value);
          }}
          onFocus={(): void => {
            setOpen(true);
          }}
          placeholder="Cerca immobile, ticket, condomino, assemblea, fornitore..."
          className="w-full h-9 pl-9 pr-3 rounded-full bg-gray-100 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-white transition"
        />
      </div>
      {showDropdown && <SearchDropdown results={results} totalHits={totalHits} onNavigate={navigate} />}
    </div>
  );
}

function SearchDropdown({
  results,
  totalHits,
  onNavigate,
}: {
  results: GlobalSearchResultDto;
  totalHits: number;
  onNavigate: (path: string) => void;
}): ReactElement {
  return (
    <div className="absolute left-0 right-0 mt-2 max-h-96 overflow-auto rounded-xl border border-gray-200 bg-white shadow-lg z-40">
      {totalHits === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nessun risultato</p>
      ) : (
        <>
          <BuildingsGroup hits={results.buildings} onNavigate={onNavigate} />
          <TicketsGroup hits={results.tickets} onNavigate={onNavigate} />
          <CondominiGroup hits={results.condomini} onNavigate={onNavigate} />
          <AssembliesGroup hits={results.assemblies} onNavigate={onNavigate} />
          <SuppliersGroup hits={results.suppliers} onNavigate={onNavigate} />
          <MaintenancesGroup hits={results.maintenances} onNavigate={onNavigate} />
          <DocumentsGroup hits={results.documents} onNavigate={onNavigate} />
        </>
      )}
    </div>
  );
}
