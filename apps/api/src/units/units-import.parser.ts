import * as XLSX from 'xlsx';

// canonical field keys recognized in an imported units file
export const UNIT_IMPORT_FIELDS = [
  'number',
  'floor',
  'type',
  'sqm',
  'millesimi',
  'foglio',
  'particella',
  'subalterno',
  'categoriaCatastale',
  'renditaCatastale',
  'occupantsCount',
] as const;

export type UnitImportField = (typeof UNIT_IMPORT_FIELDS)[number];

// italian (and a few english) header aliases, matched case-insensitively after normalization
const HEADER_ALIASES: Record<UnitImportField, string[]> = {
  number: ['numero', 'interno', 'unita', 'numero unita', 'n'],
  floor: ['piano', 'floor'],
  type: ['tipo', 'tipologia', 'type'],
  sqm: ['mq', 'superficie', 'superficie mq', 'metri quadri', 'sqm'],
  millesimi: ['millesimi'],
  foglio: ['foglio'],
  particella: ['particella'],
  subalterno: ['subalterno', 'sub'],
  categoriaCatastale: ['categoria catastale', 'categoria'],
  renditaCatastale: ['rendita catastale', 'rendita'],
  occupantsCount: ['occupanti', 'numero persone', 'persone', 'numero occupanti'],
};

export interface ImportFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

// a single data row: 1-based line number in the file plus the raw string values by field
export interface RawUnitRow {
  row: number;
  values: Partial<Record<UnitImportField, string>>;
}

export interface ParsedUnitsFile {
  recognizedFields: UnitImportField[];
  rows: RawUnitRow[];
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').replace(/_/g, ' ');
}

function isXlsx(file: ImportFile): boolean {
  const name = file.originalname.toLowerCase();
  return name.endsWith('.xlsx') || name.endsWith('.xls') || file.mimetype.includes('spreadsheet');
}

function splitDelimited(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let buf = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        buf += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === delimiter && !inQuotes) {
      out.push(buf);
      buf = '';
    } else {
      buf += c ?? '';
    }
  }
  out.push(buf);
  return out.map((s) => s.trim());
}

function detectDelimiter(headerLine: string): string {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  const tabs = (headerLine.match(/\t/g) ?? []).length;
  if (tabs > semicolons && tabs > commas) {
    return '\t';
  }
  return semicolons >= commas ? ';' : ',';
}

function readCsvMatrix(buffer: Buffer): string[][] {
  const text = buffer.toString('utf8').replace(/^﻿/, '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length === 0) {
    return [];
  }
  const delimiter = detectDelimiter(lines[0] ?? '');
  return lines.map((line) => splitDelimited(line, delimiter));
}

function cellToString(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return '';
}

function readXlsxMatrix(buffer: Buffer): string[][] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return [];
  }
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    return [];
  }
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    blankrows: false,
    defval: '',
  });
  return matrix.map((cells) => cells.map(cellToString));
}

function mapHeaders(headerRow: string[]): Map<number, UnitImportField> {
  const map = new Map<number, UnitImportField>();
  headerRow.forEach((header, index) => {
    const norm = normalizeHeader(header);
    for (const field of UNIT_IMPORT_FIELDS) {
      if (HEADER_ALIASES[field].some((alias) => normalizeHeader(alias) === norm)) {
        map.set(index, field);
        break;
      }
    }
  });
  return map;
}

function rowIsEmpty(cells: string[]): boolean {
  return cells.every((c) => c.trim() === '');
}

function buildRow(cells: string[], headerMap: Map<number, UnitImportField>, lineNumber: number): RawUnitRow {
  const values: Partial<Record<UnitImportField, string>> = {};
  for (const [colIndex, field] of headerMap.entries()) {
    const raw = (cells[colIndex] ?? '').trim();
    if (raw !== '') {
      values[field] = raw;
    }
  }
  return { row: lineNumber, values };
}

// parse an uploaded csv or xlsx buffer into recognized fields and per-line raw string rows.
// the returned row number is 1-based counting the header as row 1, so the first data row is 2.
export function parseUnitsFile(file: ImportFile): ParsedUnitsFile {
  const matrix = isXlsx(file) ? readXlsxMatrix(file.buffer) : readCsvMatrix(file.buffer);
  const headerRow = matrix[0];
  if (!headerRow) {
    return { recognizedFields: [], rows: [] };
  }
  const headerMap = mapHeaders(headerRow);
  const recognizedFields = Array.from(new Set(headerMap.values()));
  const rows: RawUnitRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i] ?? [];
    if (rowIsEmpty(cells)) {
      continue;
    }
    rows.push(buildRow(cells, headerMap, i + 1));
  }
  return { recognizedFields, rows };
}
