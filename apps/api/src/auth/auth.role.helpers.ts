import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { Role, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RoleChoice } from './types';

const ROLE_PRIORITY: Role[] = ['admin', 'staff', 'supplier', 'condomino', 'superuser'];

export function pickPrimaryRole(roles: Role[]): Role {
  if (roles.length === 0) {
    return 'condomino';
  }
  for (const candidate of ROLE_PRIORITY) {
    if (roles.includes(candidate)) {
      return candidate;
    }
  }
  return roles[0] ?? 'condomino';
}

export function resolveRoles(user: { role: Role; roles: Role[] }): Role[] {
  return user.roles.length > 0 ? user.roles : [user.role];
}

async function buildAdminChoice(
  prisma: PrismaService,
  roles: Role[],
  studioId: string | null,
): Promise<RoleChoice | null> {
  if (!roles.includes('admin') && !roles.includes('staff')) {
    return null;
  }
  const studio = studioId
    ? await prisma.client.studio.findUnique({
        where: { id: studioId },
        select: { id: true, name: true },
      })
    : null;
  const role: Role = roles.includes('admin') ? 'admin' : 'staff';
  const labelBase = role === 'admin' ? 'Amministratore' : 'Staff';
  return {
    role,
    studioId: studio?.id ?? null,
    studioName: studio?.name,
    label: studio ? `${labelBase} - ${studio.name}` : labelBase,
  };
}

export async function buildRoleChoices(
  prisma: PrismaService,
  roles: Role[],
  primaryStudioId: string | null,
): Promise<RoleChoice[]> {
  const choices: RoleChoice[] = [];
  const adminChoice = await buildAdminChoice(prisma, roles, primaryStudioId);
  if (adminChoice) {
    choices.push(adminChoice);
  }
  if (roles.includes('condomino')) {
    choices.push({ role: 'condomino', studioId: null, label: 'Area condomino' });
  }
  if (roles.includes('supplier')) {
    choices.push({ role: 'supplier', studioId: null, label: 'Area fornitore' });
  }
  if (roles.includes('superuser')) {
    choices.push({ role: 'superuser', studioId: null, label: 'Pannello superuser' });
  }
  return choices;
}

export interface UpgradeToAdminInput {
  email: string;
  password: string;
  studioName: string;
  firstName?: string;
  lastName?: string;
}

export async function performUpgradeToAdmin(
  prisma: PrismaService,
  input: UpgradeToAdminInput,
): Promise<{ user: User; studioId: string; roles: Role[] }> {
  const user = await prisma.client.user.findUnique({ where: { email: input.email } });
  if (!user || !user.isActive) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  const currentRoles = resolveRoles(user);
  if (currentRoles.includes('admin')) {
    throw new ConflictException('DUPLICATE_ENTRY');
  }
  return prisma.client.$transaction(async (tx) => {
    const defaultPlan = await tx.plan.findFirst({ where: { isDefault: true } });
    if (!defaultPlan) {
      throw new Error('No default plan configured');
    }
    const studio = await tx.studio.create({
      data: { name: input.studioName, planId: defaultPlan.id },
    });
    const newRoles = Array.from(new Set([...currentRoles, 'admin' as Role]));
    const overrideName = input.firstName && input.firstName !== user.firstName ? { firstName: input.firstName } : {};
    const overrideSurname = input.lastName && input.lastName !== user.lastName ? { lastName: input.lastName } : {};
    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: {
        roles: newRoles,
        studioId: studio.id,
        ...overrideName,
        ...overrideSurname,
      },
    });
    return { user: updatedUser, studioId: studio.id, roles: newRoles };
  });
}
