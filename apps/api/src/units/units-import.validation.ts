import { UNIT_TYPES, UnitType, UnitsImportRowErrorDto } from '@civicozero/shared';
import { RawUnitRow } from './units-import.parser';

const UNIT_TYPE_SET = new Set<string>(UNIT_TYPES);

// accepted human labels mapping to the underlying enum value
const UNIT_TYPE_LABELS: Record<string, UnitType> = {
  appartamento: 'appartamento',
  'unita indipendente': 'unita_indipendente',
  ufficio: 'ufficio',
  negozio: 'negozio',
  magazzino: 'magazzino',
  'box auto': 'box_auto',
  box: 'box_auto',
  cantina: 'cantina',
};

type RowValues = RawUnitRow['values'];

export interface ParsedUnitData {
  number: string;
  floor: number;
  type: UnitType;
  sqm: number;
  millesimi: number;
  foglio?: string;
  particella?: string;
  subalterno?: string;
  categoriaCatastale?: string;
  renditaCatastale?: number;
  occupantsCount?: number;
}

type RequiredUnitData = Pick<ParsedUnitData, 'number' | 'floor' | 'type' | 'sqm' | 'millesimi'>;

export interface RowValidation {
  data?: ParsedUnitData;
  error?: UnitsImportRowErrorDto;
}

function err(row: number, field: string, message: string): UnitsImportRowErrorDto {
  return { row, field, message };
}

function str(value: string | undefined): string {
  return (value ?? '').trim();
}

const DIACRITICS = /[\u0300-\u036f]/g;

function normalizeType(raw: string): string {
  return raw.trim().toLowerCase().normalize('NFD').replace(DIACRITICS, '').replace(/\s+/g, ' ');
}

function resolveUnitType(raw: string): UnitType | null {
  const norm = normalizeType(raw);
  if (UNIT_TYPE_SET.has(norm)) {
    return norm as UnitType;
  }
  return UNIT_TYPE_LABELS[norm] ?? null;
}

// accepts both dot decimals ("85.5") and italian comma decimals with optional dot thousands ("1.250,50")
export function parseNumeric(raw: string): number | null {
  const t = raw.trim();
  if (t === '') {
    return null;
  }
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

interface NumberBounds {
  min?: number;
  max?: number;
  integer?: boolean;
}

// parse then reject values outside the given bounds; returns null when invalid
function checkNumber(raw: string, bounds: NumberBounds): number | null {
  const n = parseNumeric(raw);
  if (n === null) {
    return null;
  }
  if (bounds.integer && !Number.isInteger(n)) {
    return null;
  }
  if (bounds.min !== undefined && n < bounds.min) {
    return null;
  }
  if (bounds.max !== undefined && n > bounds.max) {
    return null;
  }
  return n;
}

interface OptionalData {
  foglio?: string;
  particella?: string;
  subalterno?: string;
  categoriaCatastale?: string;
  renditaCatastale?: number;
  occupantsCount?: number;
}

function parseOptional(values: RowValues, row: number): { data: OptionalData; error?: UnitsImportRowErrorDto } {
  const data: OptionalData = {
    foglio: values.foglio,
    particella: values.particella,
    subalterno: values.subalterno,
    categoriaCatastale: values.categoriaCatastale,
  };
  if (values.renditaCatastale !== undefined) {
    const rendita = checkNumber(values.renditaCatastale, { min: 0 });
    if (rendita === null) {
      return { data, error: err(row, 'rendita catastale', 'rendita catastale non valida') };
    }
    data.renditaCatastale = rendita;
  }
  if (values.occupantsCount !== undefined) {
    const occupants = checkNumber(values.occupantsCount, { integer: true, min: 0 });
    if (occupants === null) {
      return { data, error: err(row, 'occupanti', 'numero occupanti non valido') };
    }
    data.occupantsCount = occupants;
  }
  return { data };
}

function validateRequired(values: RowValues, row: number): { base?: RequiredUnitData; error?: UnitsImportRowErrorDto } {
  const number = str(values.number);
  if (!number) {
    return { error: err(row, 'numero', 'numero unita mancante') };
  }
  const floor = checkNumber(str(values.floor), { integer: true, min: -5, max: 100 });
  if (floor === null) {
    return { error: err(row, 'piano', 'piano non valido') };
  }
  const type = resolveUnitType(str(values.type));
  if (!type) {
    return { error: err(row, 'tipo', 'tipo non valido') };
  }
  const sqm = checkNumber(str(values.sqm), { min: 1 });
  if (sqm === null) {
    return { error: err(row, 'superficie', 'superficie non valida') };
  }
  const millesimi = checkNumber(str(values.millesimi), { min: 0, max: 1000 });
  if (millesimi === null) {
    return { error: err(row, 'millesimi', 'millesimi non validi') };
  }
  return { base: { number, floor, type, sqm, millesimi } };
}

// validate a raw file row into typed create data, or a single row-level error on the first invalid field
export function validateUnitRow(raw: RawUnitRow): RowValidation {
  const required = validateRequired(raw.values, raw.row);
  if (required.error || !required.base) {
    return { error: required.error };
  }
  const optional = parseOptional(raw.values, raw.row);
  if (optional.error) {
    return { error: optional.error };
  }
  return { data: { ...required.base, ...optional.data } };
}
