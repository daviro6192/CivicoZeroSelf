import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import Redis from 'ioredis';
import { User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { sendEmail2faCode } from './auth-emails';
import { JwtPayload, LoginResult } from './types';
import { TokenService } from './token.service';
import { SessionService } from './session.service';
import { buildRoleChoices, pickPrimaryRole, resolveRoles } from './auth.role.helpers';

export async function assertCondominoHasUnit(prisma: PrismaService, user: { id: string; role: string }): Promise<void> {
  if (user.role !== 'condomino') {
    return;
  }
  const condomini = await prisma.client.condomino.findMany({
    where: { userId: user.id },
    select: { _count: { select: { unitCondomini: true } } },
  });
  const hasUnit = condomini.some((c) => c._count.unitCondomini > 0);
  if (!hasUnit) {
    throw new UnauthorizedException('CONDOMINO_NO_UNIT');
  }
}

export async function verifyUserCredentials(prisma: PrismaService, email: string, password: string): Promise<User> {
  const user = await prisma.client.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  return user;
}

export async function handle2faIfNeeded(
  redis: Redis,
  emailQueue: EmailQueueService,
  user: { id: string; email: string; totpEnabled: boolean; email2faEnabled: boolean },
): Promise<LoginResult | null> {
  if (!user.totpEnabled && !user.email2faEnabled) {
    return null;
  }
  const tempToken = uuid();
  await redis.set(`2fa:pending:${tempToken}`, user.id, 'EX', 300);
  if (!user.totpEnabled && user.email2faEnabled) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await redis.set(`email2fa:code:${tempToken}`, code, 'EX', 300);
    await sendEmail2faCode(emailQueue, user.email, code, 5);
  }
  return { accessToken: tempToken, refreshToken: '', requires2FA: true };
}

export interface FinalizeLoginDeps {
  prisma: PrismaService;
  tokenService: TokenService;
  sessionService: SessionService;
}

export async function finalizeMultiRoleLogin(
  deps: FinalizeLoginDeps,
  user: User,
  meta: { ip: string; userAgent: string },
): Promise<LoginResult> {
  const roles = resolveRoles(user);
  const primaryRole = pickPrimaryRole(roles);
  const sessionId = await deps.sessionService.createSession(user.id, meta.ip, meta.userAgent);
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: primaryRole,
    roles,
    studioId: user.studioId,
    sessionId,
  };
  await deps.tokenService.storeSessionData(sessionId, payload);
  const tokens = await deps.tokenService.generateTokenPair(payload);
  const base: LoginResult = { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  if (roles.length > 1) {
    const choices = await buildRoleChoices(deps.prisma, roles, user.studioId);
    return { ...base, requiresRoleChoice: true, roleChoices: choices };
  }
  return base;
}
