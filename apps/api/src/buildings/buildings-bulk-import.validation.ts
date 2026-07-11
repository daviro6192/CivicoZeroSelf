import {
  BulkCreateUnitItemDto,
  BulkCreateCondominoItemDto,
  BulkCreateBuildingImportErrorDto,
} from '@civicozero/shared';
import {
  MAIN_OWNER_SET,
  MAIN_TENANT_SET,
  normalizeTitolo,
  type BulkImportContext,
} from './buildings-bulk-import.helpers';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface UnitValidationContext {
  rowIndex: number;
  seen: Set<string>;
  ctx: BulkImportContext;
}

interface CondominoValidationContext {
  rowIndex: number;
  fileUnitNumbers: Set<string>;
  ctx: BulkImportContext;
}

interface SeenPerson {
  firstName: string;
  lastName: string;
  units: Set<string>;
}

function unitMissingRequired(item: BulkCreateUnitItemDto): boolean {
  const raw = item as unknown as Record<string, unknown>;
  return !raw.number || !raw.type || raw.floor === undefined || raw.sqm === undefined || raw.millesimi === undefined;
}

function validateUnitItem(
  item: BulkCreateUnitItemDto,
  v: UnitValidationContext,
): BulkCreateBuildingImportErrorDto | null {
  if (unitMissingRequired(item)) {
    return {
      scope: 'unit',
      rowIndex: v.rowIndex,
      identifier: item.number,
      message: 'Campi obbligatori unita mancanti',
    };
  }
  if (v.seen.has(item.number)) {
    return {
      scope: 'unit',
      rowIndex: v.rowIndex,
      identifier: item.number,
      message: `Unita ${item.number} duplicata nel file`,
    };
  }
  if (v.ctx.existingUnitNumbers.has(item.number)) {
    return {
      scope: 'unit',
      rowIndex: v.rowIndex,
      identifier: item.number,
      message: `Unita ${item.number} gia presente nel condominio`,
    };
  }
  return null;
}

function validateCondominoItem(
  item: BulkCreateCondominoItemDto,
  v: CondominoValidationContext,
): BulkCreateBuildingImportErrorDto | null {
  if (!item.firstName || !item.lastName || !item.email) {
    return condError(v.rowIndex, item.email, 'Nome, cognome ed email sono obbligatori');
  }
  if (!EMAIL_REGEX.test(item.email)) {
    return condError(v.rowIndex, item.email, 'Formato email non valido');
  }
  // unitNumber e' opzionale: un condomino senza unita viene creato come non assegnato.
  // la stessa email su piu righe (persona con piu unita) e l'esistenza nel DB sono gestite
  // a livello di gruppo in validateCondomini, non qui per singola riga.
  if (item.unitNumber && !v.fileUnitNumbers.has(item.unitNumber) && !v.ctx.existingUnitNumbers.has(item.unitNumber)) {
    return condError(v.rowIndex, item.email, `Unita ${item.unitNumber} non trovata nel file ne nel condominio`);
  }
  return validateMainFlags(item, v.rowIndex);
}

function condError(
  rowIndex: number,
  identifier: string | undefined,
  message: string,
): BulkCreateBuildingImportErrorDto {
  return { scope: 'condomino', rowIndex, identifier, message };
}

// coerenza dei flag main con il titolo della riga: una riga puo essere principale solo
// nel gruppo a cui il suo titolo appartiene, e mai in entrambi.
function validateMainFlags(
  item: BulkCreateCondominoItemDto,
  rowIndex: number,
): BulkCreateBuildingImportErrorDto | null {
  if (!item.mainOwner && !item.mainTenant) {
    return null;
  }
  const titolo = normalizeTitolo(item.titolo);
  if (item.mainOwner && item.mainTenant) {
    return condError(rowIndex, item.email, 'Una riga non puo essere sia proprietario che affittuario principale');
  }
  if (item.mainOwner && !MAIN_OWNER_SET.has(titolo)) {
    return condError(
      rowIndex,
      item.email,
      'Proprietario principale valido solo con titolo proprietario o comproprietario',
    );
  }
  if (item.mainTenant && !MAIN_TENANT_SET.has(titolo)) {
    return condError(rowIndex, item.email, 'Affittuario principale valido solo con titolo affittuario o comodatario');
  }
  return null;
}

function sameName(seen: SeenPerson, item: BulkCreateCondominoItemDto): boolean {
  return seen.firstName === item.firstName.trim().toLowerCase() && seen.lastName === item.lastName.trim().toLowerCase();
}

// righe successive con la stessa email: lecite se sono la stessa persona con un'altra unita,
// errore se i dati anagrafici differiscono o se la stessa unita e ripetuta per la stessa persona.
function validateCondominoDuplicate(
  item: BulkCreateCondominoItemDto,
  rowIndex: number,
  seen: SeenPerson,
): BulkCreateBuildingImportErrorDto | null {
  if (!sameName(seen, item)) {
    return condError(rowIndex, item.email, 'Email duplicata con dati anagrafici diversi');
  }
  if (item.unitNumber && seen.units.has(item.unitNumber)) {
    return condError(rowIndex, item.email, `Unita ${item.unitNumber} assegnata due volte allo stesso condomino`);
  }
  return null;
}

function validateUnits(
  units: BulkCreateUnitItemDto[],
  ctx: BulkImportContext,
): { errors: BulkCreateBuildingImportErrorDto[]; fileUnitNumbers: Set<string> } {
  const errors: BulkCreateBuildingImportErrorDto[] = [];
  const seen = new Set<string>();
  const fileUnitNumbers = new Set<string>();
  for (let i = 0; i < units.length; i++) {
    const item = units[i];
    if (!item) {
      continue;
    }
    const err = validateUnitItem(item, { rowIndex: i, seen, ctx });
    if (err) {
      errors.push(err);
    } else {
      seen.add(item.number);
      fileUnitNumbers.add(item.number);
    }
  }
  return { errors, fileUnitNumbers };
}

function validateCondomini(
  condomini: BulkCreateCondominoItemDto[],
  fileUnitNumbers: Set<string>,
  ctx: BulkImportContext,
): BulkCreateBuildingImportErrorDto[] {
  const errors: BulkCreateBuildingImportErrorDto[] = [];
  const seenPersons = new Map<string, SeenPerson>();
  for (let i = 0; i < condomini.length; i++) {
    const item = condomini[i];
    if (!item) {
      continue;
    }
    const err = validateCondominoItem(item, { rowIndex: i, fileUnitNumbers, ctx });
    if (err) {
      errors.push(err);
      continue;
    }
    const email = item.email.toLowerCase();
    const seen = seenPersons.get(email);
    if (seen) {
      const dupErr = validateCondominoDuplicate(item, i, seen);
      if (dupErr) {
        errors.push(dupErr);
      } else if (item.unitNumber) {
        seen.units.add(item.unitNumber);
      }
      // an existing account is reused across buildings; only a real duplicate
      // (already condomino in this building) is rejected.
    } else if (ctx.existingCondominoEmails.has(email)) {
      errors.push(condError(i, item.email, 'Condomino gia presente in questo condominio'));
    } else {
      seenPersons.set(email, {
        firstName: item.firstName.trim().toLowerCase(),
        lastName: item.lastName.trim().toLowerCase(),
        units: new Set(item.unitNumber ? [item.unitNumber] : []),
      });
    }
  }
  return errors;
}

interface MainGroupStats {
  rows: number[];
  mains: number;
}

interface UnitMainStats {
  owner: MainGroupStats;
  tenant: MainGroupStats;
}

function mainGroupOf(item: BulkCreateCondominoItemDto): 'owner' | 'tenant' | null {
  const titolo = normalizeTitolo(item.titolo);
  if (MAIN_OWNER_SET.has(titolo)) {
    return 'owner';
  }
  return MAIN_TENANT_SET.has(titolo) ? 'tenant' : null;
}

function collectMainStats(condomini: BulkCreateCondominoItemDto[], errorRows: Set<number>): Map<string, UnitMainStats> {
  const byUnit = new Map<string, UnitMainStats>();
  for (let i = 0; i < condomini.length; i++) {
    const item = condomini[i];
    if (!item?.unitNumber || errorRows.has(i)) {
      continue;
    }
    const groupKey = mainGroupOf(item);
    if (!groupKey) {
      continue;
    }
    const stats = byUnit.get(item.unitNumber) ?? { owner: { rows: [], mains: 0 }, tenant: { rows: [], mains: 0 } };
    const group = stats[groupKey];
    group.rows.push(i);
    if (item.mainOwner || item.mainTenant) {
      group.mains += 1;
    }
    byUnit.set(item.unitNumber, stats);
  }
  return byUnit;
}

function validateMainGroup(
  unitNumber: string,
  group: MainGroupStats,
  db: { count: number; hasMain: boolean },
  label: string,
): BulkCreateBuildingImportErrorDto | null {
  const firstRow = group.rows[0];
  if (firstRow === undefined) {
    return null;
  }
  if (db.hasMain && group.mains > 0) {
    return {
      scope: 'condomino',
      rowIndex: firstRow,
      identifier: unitNumber,
      message: `Unita ${unitNumber} ha gia un ${label} principale nel condominio`,
    };
  }
  const totalMembers = group.rows.length + db.count;
  if (!db.hasMain && group.mains > 1) {
    return {
      scope: 'condomino',
      rowIndex: firstRow,
      identifier: unitNumber,
      message: `Piu di un ${label} principale per l'unita ${unitNumber}`,
    };
  }
  if (!db.hasMain && totalMembers > 1 && group.mains === 0) {
    return {
      scope: 'condomino',
      rowIndex: firstRow,
      identifier: unitNumber,
      message: `Selezionare un ${label} principale per l'unita ${unitNumber}`,
    };
  }
  return null;
}

function validateUnitMains(
  unitNumber: string,
  stats: UnitMainStats,
  db: { ownerCount: number; ownerHasMain: boolean; tenantCount: number; tenantHasMain: boolean } | undefined,
): BulkCreateBuildingImportErrorDto[] {
  const checks = [
    validateMainGroup(
      unitNumber,
      stats.owner,
      { count: db?.ownerCount ?? 0, hasMain: db?.ownerHasMain ?? false },
      'proprietario',
    ),
    validateMainGroup(
      unitNumber,
      stats.tenant,
      { count: db?.tenantCount ?? 0, hasMain: db?.tenantHasMain ?? false },
      'affittuario',
    ),
  ];
  return checks.filter((e): e is BulkCreateBuildingImportErrorDto => e !== null);
}

// regole di gruppo per unita: quando proprietari (o affittuari) sono piu di uno,
// esattamente uno deve essere marcato come principale; con un membro solo il main
// e automatico e il flag e facoltativo.
function validateMainAssignments(
  condomini: BulkCreateCondominoItemDto[],
  errorRows: Set<number>,
  ctx: BulkImportContext,
): BulkCreateBuildingImportErrorDto[] {
  const errors: BulkCreateBuildingImportErrorDto[] = [];
  for (const [unitNumber, stats] of collectMainStats(condomini, errorRows)) {
    errors.push(...validateUnitMains(unitNumber, stats, ctx.existingUnitGroups.get(unitNumber)));
  }
  return errors;
}

export function validateBulkImport(
  units: BulkCreateUnitItemDto[],
  condomini: BulkCreateCondominoItemDto[],
  ctx: BulkImportContext,
): BulkCreateBuildingImportErrorDto[] {
  const { errors, fileUnitNumbers } = validateUnits(units, ctx);
  const condominiErrors = validateCondomini(condomini, fileUnitNumbers, ctx);
  const errorRows = new Set(condominiErrors.map((e) => e.rowIndex));
  const mainErrors = validateMainAssignments(condomini, errorRows, ctx);
  return [...errors, ...condominiErrors, ...mainErrors];
}
