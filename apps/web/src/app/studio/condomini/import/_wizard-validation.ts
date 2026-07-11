import type { BulkCreateCondominoItemDto } from '@civicozero/shared/dto/condomini';
import type { BulkCreateUnitItemDto } from '@civicozero/shared/dto/buildings';
import { UNIT_TYPES, MAIN_OWNER_TITOLI, MAIN_TENANT_TITOLI } from '@civicozero/shared/types/enums';
import { CF_REGEX, NAME_MAX, NAME_MIN, PHONE_REGEX } from '@/lib/validators';
import type { MappedCondominoRow } from './_wizard-lib';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNIT_TYPE_SET = new Set<string>(UNIT_TYPES);
const MAIN_OWNER_SET = new Set<string>(MAIN_OWNER_TITOLI);
const MAIN_TENANT_SET = new Set<string>(MAIN_TENANT_TITOLI);

// coerenza dei flag principale con il titolo della riga (titolo vuoto = proprietario, come il backend)
function checkMainFlags(item: BulkCreateCondominoItemDto): string | null {
  if (!item.mainOwner && !item.mainTenant) {
    return null;
  }
  const titolo = item.titolo ?? 'proprietario';
  if (item.mainOwner && item.mainTenant) {
    return 'Principale sia come proprietario che come affittuario';
  }
  if (item.mainOwner && !MAIN_OWNER_SET.has(titolo)) {
    return 'Proprietario principale richiede titolo proprietario o comproprietario';
  }
  if (item.mainTenant && !MAIN_TENANT_SET.has(titolo)) {
    return 'Affittuario principale richiede titolo affittuario o comodatario';
  }
  return null;
}

function checkName(value: string | undefined, label: string): string | null {
  if (!value) {
    return `${label} mancante`;
  }
  if (value.length < NAME_MIN || value.length > NAME_MAX) {
    return `${label} ${String(NAME_MIN)}-${String(NAME_MAX)} caratteri`;
  }
  return null;
}

function checkEmail(value: string | undefined): string | null {
  if (!value) {
    return 'Email mancante';
  }
  if (!EMAIL_REGEX.test(value)) {
    return 'Email non valida';
  }
  return null;
}

export function validateCondominoRow(item: BulkCreateCondominoItemDto): string[] {
  const errors: string[] = [];
  const checks = [
    checkName(item.firstName, 'Nome'),
    checkName(item.lastName, 'Cognome'),
    checkEmail(item.email),
    item.phone && !PHONE_REGEX.test(item.phone) ? 'Telefono non valido' : null,
    item.codiceFiscale && !CF_REGEX.test(item.codiceFiscale) ? 'Codice fiscale non valido' : null,
    checkMainFlags(item),
  ];
  for (const c of checks) {
    if (c) {
      errors.push(c);
    }
  }
  return errors;
}

export function validateUnitRow(item: BulkCreateUnitItemDto): string[] {
  const errors: string[] = [];
  if (!item.number) {
    errors.push('Numero unità mancante');
  }
  if (!(Number.isFinite(item.floor) && item.floor >= -5 && item.floor <= 100)) {
    errors.push('Piano -5/100');
  }
  if (!UNIT_TYPE_SET.has(item.type)) {
    errors.push('Tipo non valido');
  }
  if (!(item.sqm >= 1)) {
    errors.push('Superficie minimo 1');
  }
  if (!(item.millesimi >= 0 && item.millesimi <= 1000)) {
    errors.push('Millesimi 0-1000');
  }
  return errors;
}

// --- Main owner/tenant group validation (within the file) ---
// quando una unità ha più proprietari (o più affittuari) nel file, esattamente uno deve
// essere marcato come principale; con un membro solo il flag è facoltativo (main automatico).
// i conflitti con i principali già presenti in DB vengono segnalati dal backend all'import.

interface MainGroupPositions {
  rows: number[];
  mains: number[];
}

interface UnitMainGroups {
  owner: MainGroupPositions;
  tenant: MainGroupPositions;
}

function collectMainGroups(rows: MappedCondominoRow[]): Map<string, UnitMainGroups> {
  const byUnit = new Map<string, UnitMainGroups>();
  rows.forEach((r, pos) => {
    const unitNumber = (r.item.unitNumber ?? '').trim();
    if (!unitNumber) {
      return;
    }
    const titolo = r.item.titolo ?? 'proprietario';
    const isOwner = MAIN_OWNER_SET.has(titolo);
    if (!isOwner && !MAIN_TENANT_SET.has(titolo)) {
      return;
    }
    const entry = byUnit.get(unitNumber) ?? { owner: { rows: [], mains: [] }, tenant: { rows: [], mains: [] } };
    const group = isOwner ? entry.owner : entry.tenant;
    group.rows.push(pos);
    if (r.item.mainOwner || r.item.mainTenant) {
      group.mains.push(pos);
    }
    byUnit.set(unitNumber, entry);
  });
  return byUnit;
}

function appendMainGroupError(
  rows: MappedCondominoRow[],
  group: MainGroupPositions,
  label: string,
  unitNumber: string,
): void {
  if (group.rows.length > 1 && group.mains.length === 0) {
    for (const pos of group.rows) {
      rows[pos]?.errors.push(`Seleziona un ${label} principale per l'unità ${unitNumber}`);
    }
  } else if (group.mains.length > 1) {
    for (const pos of group.mains) {
      rows[pos]?.errors.push(`Più di un ${label} principale per l'unità ${unitNumber}`);
    }
  }
}

export function applyMainGroupErrors(rows: MappedCondominoRow[]): MappedCondominoRow[] {
  const out = rows.map((r) => ({ ...r, errors: [...r.errors] }));
  for (const [unitNumber, entry] of collectMainGroups(out)) {
    appendMainGroupError(out, entry.owner, 'proprietario', unitNumber);
    appendMainGroupError(out, entry.tenant, 'affittuario', unitNumber);
  }
  return out;
}
