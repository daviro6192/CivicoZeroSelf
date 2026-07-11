import type { BulkCreateCondominoItemDto } from '@civicozero/shared/dto/condomini';
import type { BulkCreateUnitItemDto } from '@civicozero/shared/dto/buildings';
import { TITOLI, type Titolo, UNIT_TYPES, type UnitType } from '@civicozero/shared/types/enums';
import { validateCondominoRow, validateUnitRow } from './_wizard-validation';
import type {
  CondominoColumnMapping,
  CondominoRowEdits,
  MappedCondominoRow,
  MappedUnitRow,
  UnitColumnMapping,
  UnitRowEdits,
} from './_wizard-lib';

const TITOLO_SET = new Set<string>(TITOLI);
const UNIT_TYPE_SET = new Set<string>(UNIT_TYPES);

function normalizeTitolo(raw: string): Titolo | undefined {
  if (!raw) {
    return undefined;
  }
  const v = raw.trim().toLowerCase();
  if (v === 'inquilino') {
    return 'affittuario';
  }
  if (v === 'nudo proprietario') {
    return 'nudo_proprietario';
  }
  return TITOLO_SET.has(v) ? (v as Titolo) : undefined;
}

function normalizeUnitType(raw: string): UnitType | undefined {
  if (!raw) {
    return undefined;
  }
  const v = raw.trim().toLowerCase().replace(/\s+/g, '_');
  return UNIT_TYPE_SET.has(v) ? (v as UnitType) : undefined;
}

function getValue(row: Record<string, string>, mapping: Record<string, string | undefined>, key: string): string {
  const col = mapping[key];
  return col ? (row[col] ?? '').trim() : '';
}

// flag booleani excel: accetta le varianti comuni di "vero", tutto il resto e' falso
const TRUE_FLAGS = new Set(['si', 'sì', 'x', '1', 'true', 'yes', 'y', 'vero']);

function parseBoolFlag(raw: string): boolean {
  return TRUE_FLAGS.has(raw.trim().toLowerCase());
}

// normalizza la virgola decimale italiana ("1,5" -> 1.5). Ritorna NaN se non numerico.
function parseLocaleNumber(raw: string): number {
  if (!raw) {
    return NaN;
  }
  return Number(raw.replace(',', '.'));
}

// come parseLocaleNumber ma arrotonda a 5 decimali: il backend valida i float con
// massimo 5 cifre decimali, quindi ripartizioni tipo 41.666667 vanno troncate per
// passare sia l'anteprima che l'import (evita il mismatch di validazione).
function parseDecimal5(raw: string): number {
  const n = parseLocaleNumber(raw);
  return Number.isFinite(n) ? Number(n.toFixed(5)) : NaN;
}

function extractCondominoItem(
  row: Record<string, string>,
  mapping: CondominoColumnMapping,
): BulkCreateCondominoItemDto {
  return {
    firstName: getValue(row, mapping, 'firstName'),
    lastName: getValue(row, mapping, 'lastName'),
    email: getValue(row, mapping, 'email'),
    unitNumber: getValue(row, mapping, 'unitNumber'),
    phone: getValue(row, mapping, 'phone') || undefined,
    codiceFiscale: getValue(row, mapping, 'codiceFiscale') || undefined,
    titolo: normalizeTitolo(getValue(row, mapping, 'titolo')),
    mainOwner: parseBoolFlag(getValue(row, mapping, 'mainOwner')) ? true : undefined,
    mainTenant: parseBoolFlag(getValue(row, mapping, 'mainTenant')) ? true : undefined,
  };
}

function extractUnitOptionalStrings(
  row: Record<string, string>,
  mapping: UnitColumnMapping,
): Pick<BulkCreateUnitItemDto, 'foglio' | 'particella' | 'subalterno' | 'categoriaCatastale'> {
  return {
    foglio: getValue(row, mapping, 'foglio') || undefined,
    particella: getValue(row, mapping, 'particella') || undefined,
    subalterno: getValue(row, mapping, 'subalterno') || undefined,
    categoriaCatastale: getValue(row, mapping, 'categoriaCatastale') || undefined,
  };
}

function extractUnitItem(row: Record<string, string>, mapping: UnitColumnMapping): BulkCreateUnitItemDto {
  const floor = parseLocaleNumber(getValue(row, mapping, 'floor'));
  const sqm = parseDecimal5(getValue(row, mapping, 'sqm'));
  // niente fallback a 0: se i millesimi non sono un numero valido, lasciamo NaN cosi
  // l'anteprima segnala l'errore invece di importare 0 in modo silenzioso.
  const millesimi = parseDecimal5(getValue(row, mapping, 'millesimi'));
  // campi opzionali numerici: se il valore non e un numero valido mandiamo undefined invece di
  // NaN (che diventerebbe null sul wire e verrebbe salvato in modo silenzioso). Gestiscono anche
  // la virgola decimale italiana tramite parseLocaleNumber/parseDecimal5.
  const renditaCatastale = parseDecimal5(getValue(row, mapping, 'renditaCatastale'));
  const occupantsCount = parseLocaleNumber(getValue(row, mapping, 'occupantsCount'));
  return {
    number: getValue(row, mapping, 'number'),
    floor: Number.isFinite(floor) ? floor : 0,
    type: normalizeUnitType(getValue(row, mapping, 'type')) ?? ('appartamento' as UnitType),
    sqm: Number.isFinite(sqm) ? sqm : 0,
    millesimi,
    ...extractUnitOptionalStrings(row, mapping),
    renditaCatastale: Number.isFinite(renditaCatastale) ? renditaCatastale : undefined,
    occupantsCount: Number.isFinite(occupantsCount) ? occupantsCount : undefined,
  };
}

export function mapCondominoRows(
  rows: Record<string, string>[],
  mapping: CondominoColumnMapping,
): MappedCondominoRow[] {
  return rows.map((row, index) => {
    const item = extractCondominoItem(row, mapping);
    const errors = validateCondominoRow(item);
    return { index, item, errors };
  });
}

export function mapUnitRows(rows: Record<string, string>[], mapping: UnitColumnMapping): MappedUnitRow[] {
  return rows.map((row, index) => {
    const item = extractUnitItem(row, mapping);
    const errors = validateUnitRow(item);
    return { index, item, errors };
  });
}

// --- Inline edits: ri-applica le correzioni di cella sull'item mappato ---
// usa lo stesso parsing/normalizzazione dell'estrazione iniziale, cosi una cella corretta
// si comporta esattamente come se fosse stata nel file di origine.

function trimEdit(raw: string | undefined): string {
  return (raw ?? '').trim();
}

function emptyToUndefined(v: string): string | undefined {
  return v.length > 0 ? v : undefined;
}

function numberOrZero(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

// ritorna la stringa corretta (trimmata) se il campo e stato editato, altrimenti il valore originale
function editedStr(raw: string | undefined, fallback: string): string {
  return raw === undefined ? fallback : raw.trim();
}

// come editedStr ma per i campi opzionali: stringa vuota -> undefined
function editedOpt(raw: string | undefined, fallback: string | undefined): string | undefined {
  return raw === undefined ? fallback : emptyToUndefined(raw.trim());
}

// nota: gli item sono oggetti tipizzati come DTO ma costruiti come literal (vedi extract*),
// quindi li ricostruiamo come literal invece di spread (no-misused-spread sulle classi DTO).
export function applyCondominoEdits(
  item: BulkCreateCondominoItemDto,
  edits: CondominoRowEdits,
): BulkCreateCondominoItemDto {
  return {
    firstName: editedStr(edits.firstName, item.firstName),
    lastName: editedStr(edits.lastName, item.lastName),
    email: editedStr(edits.email, item.email),
    unitNumber: editedStr(edits.unitNumber, item.unitNumber ?? ''),
    phone: editedOpt(edits.phone, item.phone),
    codiceFiscale: editedOpt(edits.codiceFiscale, item.codiceFiscale),
    titolo: edits.titolo === undefined ? item.titolo : normalizeTitolo(trimEdit(edits.titolo)),
    mainOwner: edits.mainOwner === undefined ? item.mainOwner : parseBoolFlag(edits.mainOwner) || undefined,
    mainTenant: edits.mainTenant === undefined ? item.mainTenant : parseBoolFlag(edits.mainTenant) || undefined,
  };
}

export function applyUnitEdits(item: BulkCreateUnitItemDto, edits: UnitRowEdits): BulkCreateUnitItemDto {
  return {
    number: editedStr(edits.number, item.number),
    floor: edits.floor === undefined ? item.floor : numberOrZero(parseLocaleNumber(trimEdit(edits.floor))),
    type: edits.type === undefined ? item.type : (normalizeUnitType(trimEdit(edits.type)) ?? item.type),
    sqm: edits.sqm === undefined ? item.sqm : numberOrZero(parseDecimal5(trimEdit(edits.sqm))),
    millesimi: edits.millesimi === undefined ? item.millesimi : parseDecimal5(trimEdit(edits.millesimi)),
    foglio: item.foglio,
    particella: item.particella,
    subalterno: item.subalterno,
    categoriaCatastale: item.categoriaCatastale,
    renditaCatastale: item.renditaCatastale,
    occupantsCount: item.occupantsCount,
  };
}

export function applyEditsToCondominoRow(
  row: MappedCondominoRow,
  edits: CondominoRowEdits | undefined,
): MappedCondominoRow {
  if (!edits || Object.keys(edits).length === 0) {
    return row;
  }
  const item = applyCondominoEdits(row.item, edits);
  return { index: row.index, item, errors: validateCondominoRow(item) };
}

export function applyEditsToUnitRow(row: MappedUnitRow, edits: UnitRowEdits | undefined): MappedUnitRow {
  if (!edits || Object.keys(edits).length === 0) {
    return row;
  }
  const item = applyUnitEdits(row.item, edits);
  return { index: row.index, item, errors: validateUnitRow(item) };
}
