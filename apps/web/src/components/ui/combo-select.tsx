'use client';

import { type ReactElement, useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DropdownCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'below' | 'above';
}

const GAP = 4;
const MIN_PANEL_HEIGHT = 160;
const VIEWPORT_MARGIN = 8;

function useDropdownPosition(triggerRef: React.RefObject<HTMLElement | null>, open: boolean): DropdownCoords | null {
  const [coords, setCoords] = useState<DropdownCoords | null>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setCoords(null);
      return;
    }
    function update(): void {
      const el = triggerRef.current;
      if (!el) {
        return;
      }
      const rect = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - GAP - VIEWPORT_MARGIN;
      const spaceAbove = rect.top - GAP - VIEWPORT_MARGIN;
      const placeAbove = spaceBelow < MIN_PANEL_HEIGHT && spaceAbove > spaceBelow;
      const maxHeight = Math.max(MIN_PANEL_HEIGHT, placeAbove ? spaceAbove : spaceBelow);
      const base = { left: rect.left, width: rect.width, maxHeight };
      // in apertura verso l'alto ancoriamo il BOTTOM del pannello appena sopra il trigger, cosi
      // resta attaccato al campo qualunque sia l'altezza reale del contenuto (evita che fluttui
      // staccato in cima allo schermo).
      if (placeAbove) {
        setCoords({ ...base, bottom: window.innerHeight - rect.top + GAP, placement: 'above' });
      } else {
        setCoords({ ...base, top: rect.bottom + GAP, placement: 'below' });
      }
    }
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, triggerRef]);

  return coords;
}

interface ComboSelectOption {
  value: string;
  label: string;
}

interface ComboSelectProps {
  label?: string;
  options?: ComboSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  error?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
}

export function ComboSelect({
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Seleziona...',
  searchable = false,
  error,
  required,
  className,
  disabled,
}: ComboSelectProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const coords = useDropdownPosition(triggerRef, open);

  const selected = options.find((o) => o.value === value);

  const filtered =
    searchable && search ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase())) : options;

  useEffect(() => {
    function handler(e: MouseEvent): void {
      const target = e.target as Node;
      const insideTrigger = ref.current?.contains(target) ?? false;
      const insideDropdown = dropdownRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insideDropdown) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
    };
  }, []);

  useEffect(() => {
    if (open && searchable && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open, searchable]);

  function handleSelect(val: string): void {
    onChange(val);
    setOpen(false);
    setSearch('');
  }

  function handleClear(e: React.MouseEvent): void {
    e.stopPropagation();
    onChange('');
    setSearch('');
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)} ref={ref}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-destructive-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) {
              setOpen(!open);
            }
          }}
          className={cn(
            'h-10 w-full rounded-xl border bg-white px-3 pr-16 text-sm text-left flex items-center',
            'focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-1',
            'transition-shadow duration-150',
            disabled && 'bg-gray-100 text-gray-400 cursor-not-allowed',
            error && 'border-destructive-500',
            !error && open && 'border-primary-400 ring-2 ring-primary-400 ring-offset-1',
            !error && !open && 'border-gray-200',
          )}
        >
          {selected ? (
            <span className="text-gray-800 truncate">{selected.label}</span>
          ) : (
            <span className="text-gray-400 truncate">{placeholder}</span>
          )}
        </button>

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="h-5 w-5 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <ChevronDown className={cn('h-4 w-4 text-gray-400 transition-transform', open && 'rotate-180')} />
        </div>

        {open &&
          coords &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={dropdownRef}
              data-combo-select-dropdown
              data-placement={coords.placement}
              style={{
                position: 'fixed',
                top: coords.top,
                bottom: coords.bottom,
                left: coords.left,
                width: coords.width,
                maxHeight: coords.maxHeight,
                zIndex: 60,
                pointerEvents: 'auto',
              }}
              className="bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden animate-fade-in flex flex-col"
            >
              {searchable && (
                <div className="p-2 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      ref={inputRef}
                      type="text"
                      className="w-full h-8 pl-8 pr-3 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-primary-400 placeholder:text-gray-400"
                      placeholder="Cerca..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="overflow-y-auto py-1 flex-1 min-h-0">
                {filtered.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">Nessun risultato</p>
                ) : (
                  filtered.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        handleSelect(opt.value);
                      }}
                      className={cn(
                        'w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-50 transition-colors',
                        opt.value === value && 'bg-primary-50 text-primary-600',
                      )}
                    >
                      <span className="flex-1 truncate">{opt.label}</span>
                      {opt.value === value && <Check className="h-4 w-4 text-primary-500 flex-shrink-0" />}
                    </button>
                  ))
                )}
              </div>
            </div>,
            document.body,
          )}
      </div>
      {error && <p className="text-xs text-destructive-500">{error}</p>}
    </div>
  );
}
