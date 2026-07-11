import * as XLSX from '@e965/xlsx';
import type { BalanceSheetLineInputDto, BalanceSheetResponseDto, BalanceSheetLineDto } from '@civicozero/shared';

export interface SupplierLookup {
  id: string;
  name: string;
}

export interface ParsedRow {
  index: number;
  raw: Record<string, string>;
  line: BalanceSheetLineInputDto;
  supplierName?: string;
  errors: string[];
}

const HEADER_KEYS = [
  { col: 'categoria', field: 'category' },
  { col: 'fornitore', field: 'supplierName' },
  { col: 'importo', field: 'amount' },
  { col: 'note', field: 'notes' },
] as const;

function normalizeKey(k: string): string {
  return k
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

function valueToString(v: unknown): string {
  if (v === null || v === undefined) {
    return '';
  }
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return String(v);
  }
  return '';
}

function normalizeRow(r: Record<string, unknown>): Record<string, string> {
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(r)) {
    normalized[normalizeKey(k)] = valueToString(v);
  }
  return normalized;
}

function parseAmount(value: string): number | null {
  if (!value.trim()) {
    return null;
  }
  const cleaned = value.replace(/\s+/g, '').replace(/€/g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

interface ParsedFields {
  category: string;
  amount: number | null;
  notes: string | undefined;
  supplierName: string | undefined;
}

function readFields(raw: Record<string, string>): ParsedFields {
  return {
    category: raw['categoria']?.trim() ?? '',
    amount: parseAmount(raw['importo'] ?? ''),
    notes: raw['note']?.trim() || undefined,
    supplierName: raw['fornitore']?.trim() || undefined,
  };
}

function resolveSupplier(
  name: string | undefined,
  suppliers: SupplierLookup[],
): { supplierId: string | undefined; error: string | null } {
  if (!name) {
    return { supplierId: undefined, error: null };
  }
  const match = suppliers.find((s) => s.name.trim().toLowerCase() === name.toLowerCase());
  if (match) {
    return { supplierId: match.id, error: null };
  }
  return { supplierId: undefined, error: `Fornitore "${name}" non trovato tra i fornitori dell immobile` };
}

function validateFields(fields: ParsedFields): string[] {
  const errors: string[] = [];
  if (!fields.category) {
    errors.push('Categoria mancante');
  }
  if (fields.amount === null) {
    errors.push('Importo mancante o non valido');
  } else if (fields.amount < 0) {
    errors.push('Importo non può essere negativo');
  }
  return errors;
}

function rowToLine(
  raw: Record<string, string>,
  suppliers: SupplierLookup[],
): { line: BalanceSheetLineInputDto; supplierName?: string; errors: string[] } {
  const fields = readFields(raw);
  const errors = validateFields(fields);
  const { supplierId, error: supplierError } = resolveSupplier(fields.supplierName, suppliers);
  if (supplierError) {
    errors.push(supplierError);
  }
  const line: BalanceSheetLineInputDto = {
    category: fields.category,
    amount: fields.amount ?? 0,
    notes: fields.notes,
    supplierId,
  };
  return { line, supplierName: fields.supplierName, errors };
}

export async function parseBalanceSheetFile(file: File, suppliers: SupplierLookup[]): Promise<ParsedRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('File vuoto: nessun foglio trovato');
  }
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    throw new Error('Foglio non leggibile');
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  return rows
    .map((r, index) => ({ raw: normalizeRow(r), index }))
    .filter(({ raw }) => Object.values(raw).some((v) => v.trim() !== ''))
    .map(({ raw, index }) => {
      const { line, supplierName, errors } = rowToLine(raw, suppliers);
      return { index, raw, line, supplierName, errors };
    });
}

export function downloadTemplate(): void {
  const headers = HEADER_KEYS.map((h) => h.col);
  const examples = [
    ['pulizie', 'Pulizie Bianchi SRL', '3200.00', 'Pulizie scale e cortile'],
    ['elettricita', '', '1480.50', 'Bolletta luce parti comuni'],
    ['ascensore', 'Ascensori Verdi SpA', '2100.00', 'Contratto manutenzione annuale'],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...examples]);
  XLSX.utils.book_append_sheet(wb, ws, 'Bilancio');
  XLSX.writeFile(wb, 'bilancio-import-template.xlsx');
}

function sanitizeFilename(s: string): string {
  return s.replace(/[^a-zA-Z0-9_\-]+/g, '-').replace(/^-+|-+$/g, '');
}

export function exportBalanceSheetToXlsx(bs: BalanceSheetResponseDto, buildingName: string): void {
  const headers = HEADER_KEYS.map((h) => h.col);
  const rows: (string | number)[][] = (bs.lines ?? []).map((l: BalanceSheetLineDto) => [
    l.category,
    l.supplierName ?? '',
    l.amount,
    l.notes ?? '',
  ]);
  rows.push(['', '', bs.total, 'TOTALE']);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  XLSX.utils.book_append_sheet(wb, ws, `${bs.type}-${String(bs.year)}`);
  const filename = `bilancio-${sanitizeFilename(buildingName)}-${bs.type}-${String(bs.year)}.xlsx`;
  XLSX.writeFile(wb, filename);
}
