import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import { BulkCreateCondominoErrorDto, BulkCreateCondominoItemDto, TITOLI } from '@civicozero/shared';
import { Role, Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { resolveMainOnAttach } from '../units/units-main.helpers';
import { withCondominoRole } from './condomini-create.helpers';

export interface BulkUnitLite {
  id: string;
  number: string;
}

export interface BulkExistingUser {
  id: string;
  role: Role;
  roles: Role[];
  isActive: boolean;
}

export interface BulkValidationContext {
  unitsByNumber: Map<string, BulkUnitLite>;
  existingUsersByEmail: Map<string, BulkExistingUser>;
  // user ids already linked as condomino in the target building (true duplicates)
  existingCondominoUserIds: Set<string>;
}

export interface PreparedBulkItem {
  item: BulkCreateCondominoItemDto;
  unitId: string;
  titolo: Titolo;
  activationToken: string;
  passwordHash: string;
  existingUser?: BulkExistingUser;
}

const TITOLO_SET = new Set<string>(TITOLI);

function normalizeTitolo(value: string | undefined): Titolo {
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

export async function prefetchBulkContext(
  prisma: PrismaService,
  buildingId: string,
  items: BulkCreateCondominoItemDto[],
): Promise<BulkValidationContext> {
  const unitNumbers = Array.from(new Set(items.map((i) => i.unitNumber).filter((n): n is string => Boolean(n))));
  const emails = Array.from(new Set(items.map((i) => i.email.toLowerCase()).filter(Boolean)));

  const [units, existingUsers] = await Promise.all([
    prisma.client.unit.findMany({
      where: { buildingId, number: { in: unitNumbers } },
      select: { id: true, number: true },
    }),
    prisma.client.user.findMany({
      where: { email: { in: emails } },
      select: { id: true, email: true, role: true, roles: true, isActive: true },
    }),
  ]);

  const unitsByNumber = new Map<string, BulkUnitLite>();
  for (const u of units) {
    unitsByNumber.set(u.number, u);
  }
  const existingUsersByEmail = new Map<string, BulkExistingUser>();
  for (const u of existingUsers) {
    existingUsersByEmail.set(u.email.toLowerCase(), { id: u.id, role: u.role, roles: u.roles, isActive: u.isActive });
  }
  const existingCondominoUserIds = await loadExistingCondominoUserIds(prisma, buildingId, existingUsers);

  return { unitsByNumber, existingUsersByEmail, existingCondominoUserIds };
}

async function loadExistingCondominoUserIds(
  prisma: PrismaService,
  buildingId: string,
  users: { id: string }[],
): Promise<Set<string>> {
  const userIds = users.map((u) => u.id);
  if (userIds.length === 0) {
    return new Set<string>();
  }
  const condomini = await prisma.client.condomino.findMany({
    where: { buildingId, userId: { in: userIds } },
    select: { userId: true },
  });
  return new Set<string>(condomini.map((c) => c.userId));
}

export async function prepareBulkItems(
  items: BulkCreateCondominoItemDto[],
  context: BulkValidationContext,
): Promise<PreparedBulkItem[]> {
  return Promise.all(
    items.map(async (item) => ({
      item,
      unitId: item.unitNumber ? (context.unitsByNumber.get(item.unitNumber)?.id ?? '') : '',
      titolo: normalizeTitolo(item.titolo),
      activationToken: uuid(),
      passwordHash: await bcrypt.hash(uuid(), 12),
      existingUser: context.existingUsersByEmail.get(item.email.toLowerCase()),
    })),
  );
}

type BulkTx = Pick<PrismaService['client'], 'user' | 'condomino' | 'unitCondomino'>;

async function resolveBulkUserId(tx: BulkTx, studioId: string, p: PreparedBulkItem): Promise<string> {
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

export async function executeBulkCreate(
  prisma: PrismaService,
  studioId: string,
  buildingId: string,
  prepared: PreparedBulkItem[],
): Promise<void> {
  await prisma.client.$transaction(async (tx) => {
    for (const p of prepared) {
      const userId = await resolveBulkUserId(tx, studioId, p);
      const condomino = await tx.condomino.create({
        data: {
          userId,
          buildingId,
          phone: p.item.phone,
          codiceFiscale: p.item.codiceFiscale,
          sharingMethod: p.item.sharingMethod ?? 'email',
        },
      });
      if (p.unitId) {
        const requested = Boolean(p.item.mainOwner || p.item.mainTenant);
        const isMain = await resolveMainOnAttach(tx, p.unitId, p.titolo, requested);
        await tx.unitCondomino.create({
          data: { unitId: p.unitId, condominoId: condomino.id, titolo: p.titolo, isMain },
        });
      }
    }
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

interface ValidationState {
  seenEmails: Set<string>;
}

function validateRequiredFields(item: BulkCreateCondominoItemDto): string | null {
  if (!item.firstName || !item.lastName || !item.email) {
    return 'Nome, cognome ed email sono obbligatori';
  }
  if (!isValidEmail(item.email)) {
    return 'Formato email non valido';
  }
  return null;
}

function validateEmailUniqueness(email: string, state: ValidationState, context: BulkValidationContext): string | null {
  const normalized = email.toLowerCase();
  if (state.seenEmails.has(normalized)) {
    return 'Email duplicata nel file';
  }
  // an existing account is reused across buildings; only a real duplicate (same
  // person already condomino in this building) is rejected.
  const existingUser = context.existingUsersByEmail.get(normalized);
  if (existingUser && context.existingCondominoUserIds.has(existingUser.id)) {
    return 'Condomino gia presente in questo condominio';
  }
  return null;
}

function validateUnit(unitNumber: string | undefined, context: BulkValidationContext): string | null {
  if (!unitNumber) {
    return null;
  }
  const unit = context.unitsByNumber.get(unitNumber);
  if (!unit) {
    return `Unita ${unitNumber} non trovata nel condominio`;
  }
  return null;
}

function validateItem(
  item: BulkCreateCondominoItemDto,
  rowIndex: number,
  state: ValidationState,
  context: BulkValidationContext,
): BulkCreateCondominoErrorDto | null {
  const required = validateRequiredFields(item);
  if (required) {
    return { rowIndex, email: item.email, message: required };
  }
  const emailError = validateEmailUniqueness(item.email, state, context);
  if (emailError) {
    return { rowIndex, email: item.email, message: emailError };
  }
  const unitError = validateUnit(item.unitNumber, context);
  if (unitError) {
    return { rowIndex, email: item.email, message: unitError };
  }
  state.seenEmails.add(item.email.toLowerCase());
  return null;
}

export function validateBulkItems(
  items: BulkCreateCondominoItemDto[],
  context: BulkValidationContext,
): BulkCreateCondominoErrorDto[] {
  const errors: BulkCreateCondominoErrorDto[] = [];
  const state: ValidationState = { seenEmails: new Set() };
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) {
      continue;
    }
    const error = validateItem(item, i, state, context);
    if (error) {
      errors.push(error);
    }
  }
  return errors;
}
