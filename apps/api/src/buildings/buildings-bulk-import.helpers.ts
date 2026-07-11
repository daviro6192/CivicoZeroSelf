import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import {
  BulkCreateUnitItemDto,
  BulkCreateCondominoItemDto,
  TITOLI,
  MAIN_OWNER_TITOLI,
  MAIN_TENANT_TITOLI,
} from '@civicozero/shared';
import { Role, Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { recomputeRevisoreObbligatorio } from './revisore.helpers';
import { withCondominoRole } from '../condomini/condomini-create.helpers';

// stato dei gruppi main (proprietari/affittuari) gia presenti in DB per una unita esistente
export interface ExistingUnitGroups {
  ownerCount: number;
  ownerHasMain: boolean;
  tenantCount: number;
  tenantHasMain: boolean;
}

export interface BulkExistingUser {
  id: string;
  role: Role;
  roles: Role[];
  isActive: boolean;
}

export interface BulkImportContext {
  existingUnitNumbers: Set<string>;
  existingUsersByEmail: Map<string, BulkExistingUser>;
  // emails already linked as condomino in the target building (true duplicates)
  existingCondominoEmails: Set<string>;
  existingUnitGroups: Map<string, ExistingUnitGroups>;
}

export interface CondominoAssignment {
  unitNumber?: string;
  titolo: Titolo;
  isMain: boolean;
}

export const MAIN_OWNER_SET = new Set<string>(MAIN_OWNER_TITOLI);
export const MAIN_TENANT_SET = new Set<string>(MAIN_TENANT_TITOLI);

// un condomino preparato rappresenta UNA persona (per email) con le sue N assegnazioni unita:
// una stessa email su piu righe del file (persona con piu unita) viene raggruppata qui.
export interface PreparedCondomino {
  item: BulkCreateCondominoItemDto;
  rowIndex: number;
  assignments: CondominoAssignment[];
  activationToken: string;
  passwordHash: string;
  existingUser?: BulkExistingUser;
}

const TITOLO_SET = new Set<string>(TITOLI);

export function normalizeTitolo(value: string | undefined): Titolo {
  if (!value) {
    return 'proprietario';
  }
  const v = value.trim().toLowerCase();
  if (v === 'inquilino') {
    return 'affittuario';
  }
  if (v === 'nudo proprietario') {
    return 'nudo_proprietario';
  }
  if (TITOLO_SET.has(v)) {
    return v as Titolo;
  }
  return 'proprietario';
}

export async function prefetchBulkImportContext(
  prisma: PrismaService,
  buildingId: string,
  units: BulkCreateUnitItemDto[],
  condomini: BulkCreateCondominoItemDto[],
): Promise<BulkImportContext> {
  const emails = Array.from(new Set(condomini.map((c) => c.email.toLowerCase()).filter(Boolean)));
  const [dbUnits, dbUsers] = await Promise.all([
    prisma.client.unit.findMany({
      where: { buildingId },
      select: { number: true, unitCondomini: { select: { titolo: true, isMain: true } } },
    }),
    emails.length > 0
      ? prisma.client.user.findMany({
          where: { email: { in: emails } },
          select: { id: true, email: true, role: true, roles: true, isActive: true },
        })
      : Promise.resolve([] as { id: string; email: string; role: Role; roles: Role[]; isActive: boolean }[]),
  ]);
  const existingUnitGroups = new Map<string, ExistingUnitGroups>();
  for (const u of dbUnits) {
    const groups: ExistingUnitGroups = { ownerCount: 0, ownerHasMain: false, tenantCount: 0, tenantHasMain: false };
    for (const uc of u.unitCondomini) {
      if (MAIN_OWNER_SET.has(uc.titolo)) {
        groups.ownerCount += 1;
        groups.ownerHasMain = groups.ownerHasMain || uc.isMain;
      } else if (MAIN_TENANT_SET.has(uc.titolo)) {
        groups.tenantCount += 1;
        groups.tenantHasMain = groups.tenantHasMain || uc.isMain;
      }
    }
    existingUnitGroups.set(u.number, groups);
  }
  const existingUsersByEmail = new Map<string, BulkExistingUser>();
  for (const u of dbUsers) {
    existingUsersByEmail.set(u.email.toLowerCase(), { id: u.id, role: u.role, roles: u.roles, isActive: u.isActive });
  }
  return {
    existingUnitNumbers: new Set(dbUnits.map((u) => u.number)),
    existingUsersByEmail,
    existingCondominoEmails: await loadExistingCondominoEmails(prisma, buildingId, dbUsers),
    existingUnitGroups,
  };
}

async function loadExistingCondominoEmails(
  prisma: PrismaService,
  buildingId: string,
  users: { id: string; email: string }[],
): Promise<Set<string>> {
  if (users.length === 0) {
    return new Set<string>();
  }
  const condomini = await prisma.client.condomino.findMany({
    where: { buildingId, userId: { in: users.map((u) => u.id) } },
    select: { userId: true },
  });
  const takenUserIds = new Set(condomini.map((c) => c.userId));
  return new Set(users.filter((u) => takenUserIds.has(u.id)).map((u) => u.email.toLowerCase()));
}

interface CondominoGroup {
  item: BulkCreateCondominoItemDto;
  rowIndex: number;
  assignments: CondominoAssignment[];
}

// raggruppa le righe per email: una persona con piu unita (stessa email su piu righe) diventa
// un solo condomino con piu assegnazioni, una per unita con il proprio titolo.
export async function prepareCondomini(
  items: BulkCreateCondominoItemDto[],
  ctx: BulkImportContext,
): Promise<PreparedCondomino[]> {
  const groups = new Map<string, CondominoGroup>();
  items.forEach((item, rowIndex) => {
    const email = item.email.toLowerCase();
    const assignment: CondominoAssignment = {
      unitNumber: item.unitNumber || undefined,
      titolo: normalizeTitolo(item.titolo),
      isMain: Boolean(item.mainOwner || item.mainTenant),
    };
    const existing = groups.get(email);
    if (existing) {
      existing.assignments.push(assignment);
    } else {
      groups.set(email, { item, rowIndex, assignments: [assignment] });
    }
  });
  return Promise.all(
    Array.from(groups.values()).map(async (g) => ({
      item: g.item,
      rowIndex: g.rowIndex,
      assignments: g.assignments,
      activationToken: uuid(),
      passwordHash: await bcrypt.hash(uuid(), 12),
      existingUser: ctx.existingUsersByEmail.get(g.item.email.toLowerCase()),
    })),
  );
}

interface UnitFileAssignments {
  owners: CondominoAssignment[];
  tenants: CondominoAssignment[];
}

function collectFileAssignments(prepared: PreparedCondomino[]): Map<string, UnitFileAssignments> {
  const byUnit = new Map<string, UnitFileAssignments>();
  const all = prepared.flatMap((p) => p.assignments).filter((a) => a.unitNumber);
  for (const a of all) {
    const unitNumber = a.unitNumber as string;
    const entry = byUnit.get(unitNumber) ?? { owners: [], tenants: [] };
    if (MAIN_OWNER_SET.has(a.titolo)) {
      entry.owners.push(a);
    } else if (MAIN_TENANT_SET.has(a.titolo)) {
      entry.tenants.push(a);
    }
    byUnit.set(unitNumber, entry);
  }
  return byUnit;
}

function autoAssignGroup(members: CondominoAssignment[], dbCount: number, dbHasMain: boolean): void {
  const only = members[0];
  if (members.length === 1 && only && !only.isMain && dbCount === 0 && !dbHasMain) {
    only.isMain = true;
  }
}

// quando il gruppo (proprietari o affittuari) di una unita conta un solo membro complessivo
// e nessun main e gia presente, quel membro diventa main d'ufficio senza flag esplicito nel file.
export function applyAutoMain(prepared: PreparedCondomino[], ctx: BulkImportContext): void {
  for (const [unitNumber, entry] of collectFileAssignments(prepared)) {
    const db = ctx.existingUnitGroups.get(unitNumber);
    autoAssignGroup(entry.owners, db?.ownerCount ?? 0, db?.ownerHasMain ?? false);
    autoAssignGroup(entry.tenants, db?.tenantCount ?? 0, db?.tenantHasMain ?? false);
  }
}

export interface BulkImportPayload {
  studioId: string;
  buildingId: string;
  units: BulkCreateUnitItemDto[];
  preparedCondomini: PreparedCondomino[];
}

type BulkTx = Pick<PrismaService['client'], 'unit' | 'user' | 'condomino' | 'unitCondomino'>;

interface CreateCondominoCtx {
  studioId: string;
  buildingId: string;
  unitIdByNumber: Map<string, string>;
}

async function resolveUnitId(
  tx: BulkTx,
  buildingId: string,
  unitNumber: string,
  unitIdByNumber: Map<string, string>,
): Promise<string> {
  const id =
    unitIdByNumber.get(unitNumber) ??
    (
      await tx.unit.findUnique({
        where: { buildingId_number: { buildingId, number: unitNumber } },
        select: { id: true },
      })
    )?.id;
  if (!id) {
    throw new Error(`Unita ${unitNumber} non risolvibile in transazione`);
  }
  return id;
}

async function resolveImportUserId(tx: BulkTx, p: PreparedCondomino, studioId: string): Promise<string> {
  if (p.existingUser) {
    const roles = withCondominoRole(p.existingUser.role, p.existingUser.roles);
    const data = {
      ...(roles ? { roles } : {}),
      ...(p.existingUser.isActive ? {} : { activationToken: p.activationToken }),
    };
    if (Object.keys(data).length > 0) {
      await tx.user.update({ where: { id: p.existingUser.id }, data });
    }
    return p.existingUser.id;
  }
  const user = await tx.user.create({
    data: {
      firstName: p.item.firstName,
      lastName: p.item.lastName,
      email: p.item.email,
      passwordHash: p.passwordHash,
      role: 'condomino',
      studioId,
      isActive: false,
      activationToken: p.activationToken,
    },
  });
  return user.id;
}

async function createPreparedCondomino(tx: BulkTx, p: PreparedCondomino, ctx: CreateCondominoCtx): Promise<void> {
  const userId = await resolveImportUserId(tx, p, ctx.studioId);
  const condomino = await tx.condomino.create({
    data: {
      userId,
      buildingId: ctx.buildingId,
      phone: p.item.phone,
      codiceFiscale: p.item.codiceFiscale,
      sharingMethod: p.item.sharingMethod ?? 'email',
    },
  });
  for (const a of p.assignments) {
    if (!a.unitNumber) {
      continue;
    }
    const unitId = await resolveUnitId(tx, ctx.buildingId, a.unitNumber, ctx.unitIdByNumber);
    await tx.unitCondomino.create({
      data: { unitId, condominoId: condomino.id, titolo: a.titolo, isMain: a.isMain },
    });
  }
}

export async function executeBulkImport(
  prisma: PrismaService,
  payload: BulkImportPayload,
): Promise<{ unitsCreated: number; condominiCreated: number }> {
  const { studioId, buildingId, units, preparedCondomini } = payload;
  await prisma.client.$transaction(async (tx) => {
    const unitIdByNumber = new Map<string, string>();
    for (const unit of units) {
      const created = await tx.unit.create({
        data: {
          buildingId,
          number: unit.number,
          floor: unit.floor,
          type: unit.type,
          sqm: unit.sqm,
          millesimi: unit.millesimi,
          foglio: unit.foglio,
          particella: unit.particella,
          subalterno: unit.subalterno,
          categoriaCatastale: unit.categoriaCatastale,
          renditaCatastale: unit.renditaCatastale,
          occupantsCount: unit.occupantsCount,
        },
      });
      unitIdByNumber.set(unit.number, created.id);
    }
    for (const p of preparedCondomini) {
      await createPreparedCondomino(tx, p, { studioId, buildingId, unitIdByNumber });
    }
  });
  await recomputeRevisoreObbligatorio(prisma, buildingId);
  return { unitsCreated: units.length, condominiCreated: preparedCondomini.length };
}
