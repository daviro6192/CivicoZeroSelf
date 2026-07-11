'use client';

import { type ReactElement, useEffect, useRef, useState } from 'react';
import { searchComuni } from 'italian-cap-comuni-province';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface ComuneSelection {
  city: string;
  cap: string;
  province: string;
}

interface ComuneSearchItem {
  nome: string;
  cap: string;
  siglaProvincia: string;
  nomeProvincia: string;
}

function dedupeByComuneAndProvince(raw: ComuneSearchItem[]): ComuneSearchItem[] {
  const seen = new Set<string>();
  const out: ComuneSearchItem[] = [];
  for (const it of raw) {
    const key = `${it.nome}|${it.siglaProvincia}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(it);
  }
  return out;
}

function searchUniqueComuni(query: string, limit: number): ComuneSearchItem[] {
  const raw = searchComuni(query, { limit: limit * 4 }) as { item: ComuneSearchItem }[];
  return dedupeByComuneAndProvince(raw.map((r) => r.item)).slice(0, limit);
}

function useOutsideClick(ref: React.RefObject<HTMLDivElement | null>, onOutside: () => void): void {
  useEffect(() => {
    const handler = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onOutside();
      }
    };
    document.addEventListener('mousedown', handler);
    return (): void => {
      document.removeEventListener('mousedown', handler);
    };
  }, [ref, onOutside]);
}

function useComuneSearch(query: string): ComuneSearchItem[] {
  const [results, setResults] = useState<ComuneSearchItem[]>([]);
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    try {
      setResults(searchUniqueComuni(query.trim(), 8));
    } catch {
      setResults([]);
    }
  }, [query]);
  return results;
}

interface ResultsListProps {
  results: ComuneSearchItem[];
  activeIdx: number;
  setActiveIdx: (idx: number) => void;
  onChoose: (it: ComuneSearchItem) => void;
}

function ResultsList({ results, activeIdx, setActiveIdx, onChoose }: ResultsListProps): ReactElement {
  return (
    <ul className="absolute z-50 mt-1 w-full max-h-72 overflow-y-auto rounded-md border bg-popover shadow-lg">
      {results.map((it, idx) => (
        <li
          key={`${it.nome}-${it.siglaProvincia}-${it.cap}`}
          className={cn(
            'px-3 py-2 cursor-pointer text-sm flex items-center justify-between gap-2',
            idx === activeIdx ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50',
          )}
          onMouseEnter={() => {
            setActiveIdx(idx);
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            onChoose(it);
          }}
        >
          <span className="truncate">
            <strong>{it.nome}</strong>
            <span className="text-muted-foreground"> ({it.siglaProvincia})</span>
          </span>
          <span className="font-mono text-xs text-muted-foreground shrink-0">{it.cap}</span>
        </li>
      ))}
    </ul>
  );
}

interface ComuneAutocompleteProps {
  id?: string;
  value: string;
  onChange: (city: string) => void;
  onSelect: (selection: ComuneSelection) => void;
  placeholder?: string;
  required?: boolean;
}

export function ComuneAutocomplete({
  id = 'comune',
  value,
  onChange,
  onSelect,
  placeholder = 'Es. Milano',
  required,
}: ComuneAutocompleteProps): ReactElement {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const results = useComuneSearch(query);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useOutsideClick(wrapRef, () => {
    setOpen(false);
  });

  const choose = (item: ComuneSearchItem): void => {
    onSelect({ city: item.nome, cap: item.cap, province: item.siglaProvincia });
    setQuery(item.nome);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!open || results.length === 0) {
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(Math.min(activeIdx + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(Math.max(activeIdx - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const it = results[activeIdx];
      if (it) {
        choose(it);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="space-y-2" ref={wrapRef}>
      <Label htmlFor={id}>Comune {required && <span className="text-destructive">*</span>}</Label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
            setActiveIdx(0);
          }}
          onFocus={() => {
            if (results.length > 0) {
              setOpen(true);
            }
          }}
          onKeyDown={onKey}
        />
        {open && results.length > 0 && (
          <ResultsList results={results} activeIdx={activeIdx} setActiveIdx={setActiveIdx} onChoose={choose} />
        )}
      </div>
    </div>
  );
}
