import * as XLSX from '@e965/xlsx';
import type { BulkCreateMaintenanceItemDto } from '@civicozero/shared';

export interface ParsedRow {
  index: number;
  raw: Record<string, string>;
  item: BulkCreateMaintenanceItemDto;
  errors: string[];
}

const HEADER_KEYS: { col: string; field: keyof BulkCreateMaintenanceItemDto }[] = [
  { col: 'titolo', field: 'title' },
  { col: 'categoria', field: 'category' },
  { col: 'priorità', field: 'priority' },
  { col: 'costo', field: 'cost' },
  { col: 'descrizione', field: 'description' },
  { col: 'note', field: 'notes' },
  { col: 'data_programmata', field: 'scheduledDate' },
  { col: 'fornitore_id', field: 'supplierId' },
];

const VALID_CATEGORIES = new Set([
  'idraulica',
  'elettricita',
  'pulizie',
  'ascensori',
  'giardinaggio',
  'edilizia',
  'altro',
]);
const VALID_PRIORITIES = new Set(['alta', 'media', 'bassa']);

function normalizeKey(k: string): string {
  return k
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

function assignField(item: Record<string, unknown>, field: keyof BulkCreateMaintenanceItemDto, value: string): void {
  if (field === 'cost') {
    const n = Number(value.replace(',', '.'));
    if (Number.isFinite(n)) {
      item[field] = n;
    }
  } else {
    item[field] = value.trim();
  }
}

function rowToItem(raw: Record<string, string>): BulkCreateMaintenanceItemDto {
  const item: Record<string, unknown> = {};
  for (const { col, field } of HEADER_KEYS) {
    const value = raw[col];
    if (value && value.trim()) {
      assignField(item, field, value);
    }
  }
  return item as unknown as BulkCreateMaintenanceItemDto;
}

function validateItem(item: BulkCreateMaintenanceItemDto): string[] {
  const loose = item as Partial<BulkCreateMaintenanceItemDto>;
  const errors: string[] = [];
  if (!loose.title || loose.title.length < 5) {
    errors.push('Titolo mancante o troppo corto (min 5 caratteri)');
  }
  if (!loose.category) {
    errors.push('Categoria mancante');
  } else if (!VALID_CATEGORIES.has(loose.category as string)) {
    errors.push(`Categoria "${loose.category}" non valida`);
  }
  if (loose.priority && !VALID_PRIORITIES.has(loose.priority as string)) {
    errors.push(`Priorità "${loose.priority}" non valida (alta|media|bassa)`);
  }
  if (loose.scheduledDate && Number.isNaN(new Date(loose.scheduledDate).getTime())) {
    errors.push(`Data "${loose.scheduledDate}" non valida (atteso YYYY-MM-DD)`);
  }
  return errors;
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

export async function parseMaintenanceFile(file: File): Promise<ParsedRow[]> {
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
  return rows.map((r, index) => {
    const normalized = normalizeRow(r);
    const item = rowToItem(normalized);
    const errors = validateItem(item);
    return { index, raw: normalized, item, errors };
  });
}

export function downloadTemplate(): void {
  const headers = HEADER_KEYS.map((h) => h.col);
  const example = [
    'Riparazione caldaia',
    'idraulica',
    'alta',
    '500.00',
    'Caldaia condominiale piano interrato',
    '',
    '2026-06-15',
    '',
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  XLSX.utils.book_append_sheet(wb, ws, 'Manutenzioni');
  XLSX.writeFile(wb, 'manutenzioni-import-template.xlsx');
}
