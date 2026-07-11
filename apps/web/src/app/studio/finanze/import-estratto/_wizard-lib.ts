import Papa from 'papaparse';
import * as XLSX from '@e965/xlsx';
import type { BulkCreateTransactionItemDto } from '@civicozero/shared/dto/finance';

export type FieldKey = 'date' | 'description' | 'amount' | 'type' | 'category';

export const FIELD_LABELS: Record<FieldKey, string> = {
  date: 'Data',
  description: 'Descrizione',
  amount: 'Importo',
  type: 'Tipo',
  category: 'Categoria',
};

export const REQUIRED_FIELDS: FieldKey[] = ['date', 'description', 'amount'];
export const OPTIONAL_FIELDS: FieldKey[] = ['type', 'category'];

export interface ParsedFile {
  fileName: string;
  headers: string[];
  rows: Record<string, string>[];
}

export type ColumnMapping = Partial<Record<FieldKey, string>>;

export interface MappedRow {
  index: number;
  item: BulkCreateTransactionItemDto;
  errors: string[];
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export async function parseFile(file: File): Promise<ParsedFile> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv')) {
    return parseCsv(file);
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return parseXlsx(file);
  }
  throw new Error('Formato file non supportato. Usa CSV o XLSX.');
}

async function parseCsv(file: File): Promise<ParsedFile> {
  const text = await file.text();
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return { fileName: file.name, headers: result.meta.fields ?? [], rows: result.data };
}

async function parseXlsx(file: File): Promise<ParsedFile> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Il file non contiene fogli di lavoro');
  }
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error('Foglio di lavoro non trovato');
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const headers = rows.length > 0 && rows[0] ? Object.keys(rows[0]) : [];
  return { fileName: file.name, headers, rows: rows.map(normalizeRow) };
}

function normalizeRow(row: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value === null || value === undefined) {
      out[key] = '';
    } else if (typeof value === 'string') {
      out[key] = value;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      out[key] = String(value);
    } else {
      out[key] = '';
    }
  }
  return out;
}

// l'ultimo separatore e' il decimale, l'altro e' separatore di migliaia
function normalizeMixedSeparators(s: string): string | null {
  const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
  const cut = s.lastIndexOf(decimal);
  const intPart = s.slice(0, cut).replace(/[.,]/g, '');
  const fracPart = s.slice(cut + 1);
  return /^\d+$/.test(fracPart) ? `${intPart}.${fracPart}` : null;
}

// con piu' punti devono essere separatori di migliaia (gruppi da 3 cifre), altrimenti malformato
function normalizeDotsOnly(s: string): string | null {
  const parts = s.split('.');
  if (parts.length <= 2) {
    return s;
  }
  const first = parts[0] ?? '';
  const groupsOk = first.length >= 1 && first.length <= 3 && parts.slice(1).every((p) => p.length === 3);
  return groupsOk ? parts.join('') : null;
}

// sceglie l'interpretazione dei separatori (migliaia vs decimale) per la parte senza segno
function normalizeAmountString(s: string): string | null {
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    return normalizeMixedSeparators(s);
  }
  if (hasComma) {
    return (s.match(/,/g) ?? []).length > 1 ? null : s.replace(',', '.');
  }
  if (hasDot) {
    return normalizeDotsOnly(s);
  }
  return s;
}

// normalizza un importo gestendo simbolo valuta, separatori migliaia/decimali italiani e segno.
// ritorna null se il valore non e' un numero leggibile (es. formati ambigui/malformati come
// "1.105.30"), cosi l'anteprima lo segnala invece di importarlo con un valore sbagliato.
function parseSignedAmount(raw: string): number | null {
  const stripped = raw.replace(/[^\d,.\-]/g, '');
  if (!/\d/.test(stripped)) {
    return null;
  }
  const negative = stripped.includes('-');
  const normalized = normalizeAmountString(stripped.replace(/-/g, ''));
  const num = normalized === null ? NaN : Number(normalized);
  if (!Number.isFinite(num)) {
    return null;
  }
  return negative ? -num : num;
}

function resolveTransactionType(signed: number | null, rawType: string): 'entrata' | 'uscita' {
  if (rawType) {
    const lower = rawType.toLowerCase();
    return lower.includes('uscita') || lower.includes('expense') ? 'uscita' : 'entrata';
  }
  return signed !== null && signed < 0 ? 'uscita' : 'entrata';
}

function amountErrors(amount: number, signed: number | null, rawAmount: string): string[] {
  if (signed === null) {
    return [`Importo non leggibile: "${rawAmount}"`];
  }
  return amount < 0.01 ? ['Importo non valido'] : [];
}

function normalizeDate(raw: string): string {
  if (DATE_REGEX.test(raw)) {
    return raw;
  }
  const parts = raw.split(/[/\-.]/);
  if (parts.length === 3) {
    const [a, b, c] = parts;
    if (!a || !b || !c) {
      return raw;
    }
    if (a.length === 4) {
      return `${a}-${b.padStart(2, '0')}-${c.padStart(2, '0')}`;
    }
    if (c.length === 4) {
      return `${c}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
    }
  }
  return raw;
}

export function mapRows(rows: Record<string, string>[], mapping: ColumnMapping): MappedRow[] {
  return rows.map((row, index) => {
    const get = (key: FieldKey): string => {
      const col = mapping[key];
      return col ? (row[col] ?? '').trim() : '';
    };
    const rawAmount = get('amount');
    const signed = parseSignedAmount(rawAmount);
    const item: BulkCreateTransactionItemDto = {
      date: normalizeDate(get('date')),
      description: get('description'),
      amount: signed === null ? 0 : Math.abs(signed),
      type: resolveTransactionType(signed, get('type')),
      category: get('category') || undefined,
    };
    const errors: string[] = [];
    if (!DATE_REGEX.test(item.date)) {
      errors.push('Data non valida');
    }
    if (!item.description) {
      errors.push('Descrizione mancante');
    }
    errors.push(...amountErrors(item.amount, signed, rawAmount));
    return { index, item, errors };
  });
}

export function isMappingComplete(mapping: ColumnMapping): boolean {
  return REQUIRED_FIELDS.every((f) => Boolean(mapping[f]));
}

export function autoGuessMapping(headers: string[]): ColumnMapping {
  const norm = new Map<string, string>();
  for (const h of headers) {
    norm.set(h.toLowerCase().replace(/[_\s]/g, ''), h);
  }
  const guesses: Record<FieldKey, string[]> = {
    date: ['data', 'date', 'valuta', 'datavaluta', 'datacontabile'],
    description: ['descrizione', 'description', 'causale', 'motivo'],
    amount: ['importo', 'amount', 'dare', 'avere', 'entrata', 'uscita'],
    type: ['tipo', 'type', 'segno'],
    category: ['categoria', 'category'],
  };
  const mapping: ColumnMapping = {};
  for (const [field, candidates] of Object.entries(guesses) as [FieldKey, string[]][]) {
    for (const c of candidates) {
      const match = norm.get(c);
      if (match) {
        mapping[field] = match;
        break;
      }
    }
  }
  return mapping;
}

export function downloadTemplate(): void {
  const headers = ['data', 'descrizione', 'importo', 'tipo', 'categoria'];
  const examples = [
    ['2026-01-15', 'Pagamento pulizie scale', '250.00', 'uscita', 'pulizie'],
    ['2026-01-20', 'Rata condominiale Rossi', '180.00', 'entrata', 'rate'],
  ];
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...examples]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Movimenti');
  XLSX.writeFile(book, 'template-estratto-conto.xlsx');
}
