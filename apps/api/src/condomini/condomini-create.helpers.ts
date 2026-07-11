import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import { ConflictException } from '@nestjs/common';
import type { Role, User } from '@prisma/client';
import type { CreateCondominoDto } from '@civicozero/shared';
import type { PrismaService } from '../prisma/prisma.service';

export interface ResolvedCondominoUser {
  userId: string;
  isActive: boolean;
  activationToken: string | null;
  isNewUser: boolean;
}

export type ExistingCondominoUser = Pick<User, 'id' | 'role' | 'roles' | 'isActive' | 'activationToken'>;

/**
 * Compute the roles array that grants 'condomino' without altering the primary
 * role. Returns null when the role is already present (nothing to persist).
 */
export function withCondominoRole(role: Role, roles: Role[]): Role[] | null {
  const current = roles.length > 0 ? roles : [role];
  if (current.includes('condomino')) {
    return null;
  }
  return Array.from(new Set([...current, 'condomino' as Role]));
}

/**
 * Reject a second condomino for the same (user, building) pair: a person may be
 * a condomino across several buildings but only once per building.
 */
export async function assertNoDuplicateCondomino(
  prisma: PrismaService,
  userId: string,
  buildingId: string,
): Promise<void> {
  const existing = await prisma.client.condomino.findFirst({
    where: { userId, buildingId },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictException('DUPLICATE_ENTRY');
  }
}

async function grantCondominoRole(prisma: PrismaService, user: ExistingCondominoUser): Promise<void> {
  const roles = withCondominoRole(user.role, user.roles);
  if (!roles) {
    return;
  }
  await prisma.client.user.update({ where: { id: user.id }, data: { roles } });
}

/**
 * Reuse an already existing account for a new condomino membership. Grants the
 * 'condomino' role when missing and, for accounts that never completed the
 * invite, reuses or regenerates the activation token so the invite stays valid.
 */
export async function reuseExistingUser(
  prisma: PrismaService,
  user: ExistingCondominoUser,
): Promise<ResolvedCondominoUser> {
  await grantCondominoRole(prisma, user);
  if (user.isActive) {
    return { userId: user.id, isActive: true, activationToken: null, isNewUser: false };
  }
  const activationToken = user.activationToken ?? uuid();
  if (!user.activationToken) {
    await prisma.client.user.update({ where: { id: user.id }, data: { activationToken } });
  }
  return { userId: user.id, isActive: false, activationToken, isNewUser: false };
}

/**
 * Create a brand new inactive account with an activation token (legacy path used
 * when no account exists for the invited email).
 */
export async function createInactiveUser(
  prisma: PrismaService,
  studioId: string,
  dto: CreateCondominoDto,
): Promise<ResolvedCondominoUser> {
  const activationToken = uuid();
  const passwordHash = await bcrypt.hash(uuid(), 12);
  const user = await prisma.client.user.create({
    data: {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      passwordHash,
      role: 'condomino',
      studioId,
      isActive: false,
      activationToken,
    },
  });
  return { userId: user.id, isActive: false, activationToken, isNewUser: true };
}
