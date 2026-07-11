import * as XLSX from '@e965/xlsx';

export interface ParseResult<T> {
  items: T[];
  rowErrors: { row: number; message: string }[];
}

export interface FieldSpec<T> {
  key: keyof T;
  aliases: string[];
  required?: boolean;
  parse?: (raw: string) => unknown;
  type?: 'string' | 'number' | 'boolean';
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, '').replace(/_/g, '');
}

const TRUE_VALUES = new Set(['true', 'vero', 'si', 'yes', '1', 'x']);
const FALSE_VALUES = new Set(['false', 'falso', 'no', '0', '']);

function parseBoolean(raw: string): boolean | null {
  const v = raw.trim().toLowerCase();
  if (TRUE_VALUES.has(v)) {return true;}
  if (FALSE_VALUES.has(v)) {return false;}
  return null;
}

function parseNumber(raw: string): number | null {
  const v = raw.trim().replace(',', '.');
  if (v === '') {return null;}
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function mapHeadersToFields<T>(headers: string[], specs: FieldSpec<T>[]): Map<number, FieldSpec<T>> {
  const map = new Map<number, FieldSpec<T>>();
  headers.forEach((h, i) => {
    const norm = normalizeHeader(h);
    const spec = specs.find((s) => s.aliases.some((a) => normalizeHeader(a) === norm));
    if (spec) {map.set(i, spec);}
  });
  return map;
}

function applyCellValue<T>(item: Record<string, unknown>, errors: string[], spec: FieldSpec<T>, raw: string): void {
  if (spec.parse) {
    item[spec.key as string] = spec.parse(raw);
    return;
  }
  if (spec.type === 'number') {
    const n = parseNumber(raw);
    if (n === null && spec.required) {errors.push(`${String(spec.key)} non numerico`);}
    else if (n !== null) {item[spec.key as string] = n;}
    return;
  }
  if (spec.type === 'boolean') {
    const b = parseBoolean(raw);
    if (b === null && spec.required) {errors.push(`${String(spec.key)} non booleano`);}
    else if (b !== null) {item[spec.key as string] = b;}
    return;
  }
  item[spec.key as string] = raw.trim();
}

function buildItem<T>(
  row: string[],
  headerMap: Map<number, FieldSpec<T>>,
): { item: Record<string, unknown>; errors: string[] } {
  const item: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const [colIdx, spec] of headerMap.entries()) {
    const raw = row[colIdx] ?? '';
    if (raw === '' && !spec.required) {continue;}
    if (raw === '' && spec.required) {
      errors.push(`${String(spec.key)} mancante`);
      continue;
    }
    applyCellValue(item, errors, spec, raw);
  }
  return { item, errors };
}

function findMissingHeaders<T>(specs: FieldSpec<T>[], headerMap: Map<number, FieldSpec<T>>): string[] {
  return specs
    .filter((s) => s.required)
    .filter((s) => ![...headerMap.values()].some((m) => m.key === s.key))
    .map((s) => String(s.key));
}

export function parseSheet<T>(buffer: ArrayBuffer, specs: FieldSpec<T>[]): ParseResult<T> {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {return { items: [], rowErrors: [{ row: 0, message: 'File vuoto' }] };}
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {return { items: [], rowErrors: [{ row: 0, message: 'Foglio non leggibile' }] };}
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '', raw: false });
  if (rows.length === 0) {return { items: [], rowErrors: [{ row: 0, message: 'Nessuna riga' }] };}
  const headers = rows[0] ?? [];
  const headerMap = mapHeadersToFields(headers, specs);
  const missing = findMissingHeaders(specs, headerMap);
  if (missing.length > 0) {
    return { items: [], rowErrors: [{ row: 0, message: `Colonne obbligatorie mancanti: ${missing.join(', ')}` }] };
  }
  const items: T[] = [];
  const rowErrors: { row: number; message: string }[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || row.every((c) => c.trim() === '')) {continue;}
    const { item, errors } = buildItem<T>(row, headerMap);
    if (errors.length > 0) {
      rowErrors.push({ row: i + 1, message: errors.join('; ') });
    } else {
      items.push(item as T);
    }
  }
  return { items, rowErrors };
}
