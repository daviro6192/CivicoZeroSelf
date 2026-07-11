import * as XLSX from '@e965/xlsx';
import type { BulkCreateCondominoItemDto } from '@civicozero/shared/dto/condomini';
import type { BulkCreateUnitItemDto } from '@civicozero/shared/dto/buildings';
import { applyMainGroupErrors } from './_wizard-validation';

// --- Field keys ---

export type CondominoFieldKey =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'codiceFiscale'
  | 'unitNumber'
  | 'titolo'
  | 'mainOwner'
  | 'mainTenant';

export type UnitFieldKey =
  | 'number'
  | 'floor'
  | 'type'
  | 'sqm'
  | 'millesimi'
  | 'foglio'
  | 'particella'
  | 'subalterno'
  | 'categoriaCatastale'
  | 'renditaCatastale'
  | 'occupantsCount';

export const CONDOMINO_FIELD_LABELS: Record<CondominoFieldKey, string> = {
  firstName: 'Nome',
  lastName: 'Cognome',
  email: 'Email',
  phone: 'Telefono',
  codiceFiscale: 'Codice fiscale',
  unitNumber: 'Numero unità',
  titolo: 'Titolo',
  mainOwner: 'Proprietario principale',
  mainTenant: 'Affittuario principale',
};

export const UNIT_FIELD_LABELS: Record<UnitFieldKey, string> = {
  number: 'Numero',
  floor: 'Piano',
  type: 'Tipo',
  sqm: 'Superficie (mq)',
  millesimi: 'Millesimi',
  foglio: 'Foglio',
  particella: 'Particella',
  subalterno: 'Subalterno',
  categoriaCatastale: 'Categoria catastale',
  renditaCatastale: 'Rendita catastale',
  occupantsCount: 'Numero persone',
};

export const CONDOMINO_REQUIRED_FIELDS: CondominoFieldKey[] = ['firstName', 'lastName', 'email'];
export const CONDOMINO_OPTIONAL_FIELDS: CondominoFieldKey[] = [
  'unitNumber',
  'phone',
  'codiceFiscale',
  'titolo',
  'mainOwner',
  'mainTenant',
];
export const UNIT_REQUIRED_FIELDS: UnitFieldKey[] = ['number', 'floor', 'type', 'sqm', 'millesimi'];
export const UNIT_OPTIONAL_FIELDS: UnitFieldKey[] = [
  'foglio',
  'particella',
  'subalterno',
  'categoriaCatastale',
  'renditaCatastale',
  'occupantsCount',
];

// --- Parsed file shape ---

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ParsedFile {
  fileName: string;
  units: ParsedSheet | null;
  condomini: ParsedSheet | null;
}

export type CondominoColumnMapping = Partial<Record<CondominoFieldKey, string>>;
export type UnitColumnMapping = Partial<Record<UnitFieldKey, string>>;

export interface MappedCondominoRow {
  index: number;
  item: BulkCreateCondominoItemDto;
  errors: string[];
}

export interface MappedUnitRow {
  index: number;
  item: BulkCreateUnitItemDto;
  errors: string[];
}

// --- Inline edits (correzione celle in anteprima) ---
// le modifiche sono memorizzate come stringhe grezze per campo, indicizzate per riga,
// e ri-applicate sull'item mappato (con ri-parsing/validazione) prima dell'import.

export type CondominoRowEdits = Partial<Record<CondominoFieldKey, string>>;
export type UnitRowEdits = Partial<Record<UnitFieldKey, string>>;
export type CondominoEditsMap = Record<number, CondominoRowEdits>;
export type UnitEditsMap = Record<number, UnitRowEdits>;

// --- Parser ---

export async function parseFile(file: File): Promise<ParsedFile> {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
    throw new Error('Solo file XLSX supportati. Converti il CSV in Excel.');
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const units = extractSheet(workbook, ['unita', 'unità', 'units']);
  const condomini = extractSheet(workbook, ['condomini', 'condomino']);
  if (!units && !condomini) {
    throw new Error('Foglio non riconosciuto. Usa il template scaricabile (fogli "Unità" e "Condomini").');
  }
  return { fileName: file.name, units, condomini };
}

function extractSheet(workbook: XLSX.WorkBook, candidateNames: string[]): ParsedSheet | null {
  const lower = workbook.SheetNames.map((n) => n.toLowerCase());
  const idx = lower.findIndex((n) => candidateNames.includes(n));
  if (idx === -1) {
    return null;
  }
  const sheetName = workbook.SheetNames[idx];
  if (!sheetName) {
    return null;
  }
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    return null;
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '' });
  if (rows.length === 0) {
    return null;
  }
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  return { headers, rows: rows.map((r) => normalizeRow(r)) };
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

// --- Template ---

export function downloadTemplate(): void {
  const unitHeaders: UnitFieldKey[] = [
    'number',
    'floor',
    'type',
    'sqm',
    'millesimi',
    'occupantsCount',
    'foglio',
    'particella',
    'subalterno',
    'categoriaCatastale',
    'renditaCatastale',
  ];
  const unitExamples: (string | number)[][] = [
    ['12A', 3, 'appartamento', 85, 120, 3, '125', '340', '5', 'A/2', 750],
    ['13B', 4, 'appartamento', 70, 95, 2, '', '', '', '', ''],
    ['14C', 5, 'box_auto', 18, 30, '', '', '', '', '', ''],
  ];
  const condominoHeaders: CondominoFieldKey[] = [
    'firstName',
    'lastName',
    'email',
    'phone',
    'codiceFiscale',
    'unitNumber',
    'titolo',
    'mainOwner',
    'mainTenant',
  ];
  const condominoExamples: string[][] = [
    [
      'Mario',
      'Rossi',
      'mario.rossi@example.com',
      '+39 333 1234567',
      'RSSMRA80A01F205X',
      '12A',
      'proprietario',
      'si',
      '',
    ],
    [
      'Luigia',
      'Bianchi',
      'luigia.bianchi@example.com',
      '+39 333 1234568',
      'BNCLGU82B41F205X',
      '12A',
      'comproprietario',
      '',
      '',
    ],
    ['Luca', 'Verdi', 'luca.verdi@example.com', '+39 338 9876543', '', '12A', 'affittuario', '', 'si'],
    ['Anna', 'Neri', 'anna.neri@example.com', '+39 339 1112223', '', '13B', 'proprietario', '', ''],
  ];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([unitHeaders, ...unitExamples]), 'Unità');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([condominoHeaders, ...condominoExamples]), 'Condomini');
  XLSX.writeFile(book, 'condominio-import-template.xlsx');
}

// --- Mapping (re-exported from _wizard-mappers) ---

export { mapCondominoRows, mapUnitRows, applyEditsToCondominoRow, applyEditsToUnitRow } from './_wizard-mappers';

// --- Row validation ---

// --- Cross-sheet validation against existing DB unitNumbers ---

export interface CrossValidationContext {
  existingUnitNumbers: Set<string>;
}

export function applyCrossValidation(
  unitRows: MappedUnitRow[],
  condominoRows: MappedCondominoRow[],
  ctx: CrossValidationContext,
): { unitRows: MappedUnitRow[]; condominoRows: MappedCondominoRow[] } {
  const fileUnitNumbers = new Set<string>();
  const seenUnitNumbersInFile = new Map<string, number>();
  const adjustedUnits = unitRows.map((u) => {
    const errors = [...u.errors];
    if (u.item.number) {
      if (ctx.existingUnitNumbers.has(u.item.number)) {
        errors.push(`Unità ${u.item.number} già presente nel condominio`);
      }
      const seen = seenUnitNumbersInFile.get(u.item.number);
      if (seen !== undefined) {
        errors.push(`Unità ${u.item.number} duplicata nel file`);
      } else {
        seenUnitNumbersInFile.set(u.item.number, u.index);
        fileUnitNumbers.add(u.item.number);
      }
    }
    return { ...u, errors };
  });
  const adjustedCondomini = condominoRows.map((c) => {
    const errors = [...c.errors];
    if (
      c.item.unitNumber &&
      !fileUnitNumbers.has(c.item.unitNumber) &&
      !ctx.existingUnitNumbers.has(c.item.unitNumber)
    ) {
      errors.push(
        `Unità "${c.item.unitNumber}" non esiste. Aggiungila nel foglio "Unità" del file, oppure crea prima l'unità nell'immobile.`,
      );
    }
    return { ...c, errors };
  });
  return { unitRows: adjustedUnits, condominoRows: applyMainGroupErrors(adjustedCondomini) };
}

// --- Mapping completeness + auto-guess ---

export function isCondominoMappingComplete(mapping: CondominoColumnMapping): boolean {
  return CONDOMINO_REQUIRED_FIELDS.every((field) => Boolean(mapping[field]));
}

export function isUnitMappingComplete(mapping: UnitColumnMapping): boolean {
  return UNIT_REQUIRED_FIELDS.every((field) => Boolean(mapping[field]));
}

export { autoGuessCondominoMapping, autoGuessUnitMapping } from './_wizard-guesses';
