import { Injectable, UnauthorizedException, BadRequestException, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { sendSecurityAlert } from './auth-emails';
import { changePassword, completePasswordReset, startPasswordReset } from './password-reset.helpers';
import { REDIS_CLIENT } from '../redis/redis.module';
import { TokenService } from './token.service';
import { SessionService } from './session.service';
import { JwtPayload, LoginResult, RegisterInput, USER_PROFILE_SELECT } from './types';
import { loadActivationInfo, saveConsentRecords, ActivationInfo } from './auth.activation.helpers';
import { performRegister } from './auth.register.helpers';
import { assertCondominoHasUnit, handle2faIfNeeded, verifyUserCredentials } from './auth.login.helpers';
import {
  buildRoleChoices,
  performUpgradeToAdmin,
  pickPrimaryRole,
  resolveRoles,
  type UpgradeToAdminInput,
} from './auth.role.helpers';

@Injectable()
export class AuthService {
  private readonly appUrl: string;

  // eslint-disable-next-line max-params
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
    private readonly config: ConfigService,
    private readonly emailQueue: EmailQueueService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    this.appUrl = this.config.getOrThrow<string>('APP_URL');
  }

  async register(input: RegisterInput, ip: string, userAgent: string): Promise<LoginResult> {
    const result = await performRegister(
      { prisma: this.prisma, emailQueue: this.emailQueue, appUrl: this.appUrl },
      input,
      { ip, userAgent },
    );
    return this.createAuthSession({
      userId: result.userId,
      email: result.email,
      role: 'admin',
      roles: ['admin'],
      studioId: result.studioId,
      ip,
      userAgent,
    });
  }

  async upgradeToAdmin(input: UpgradeToAdminInput & { ip: string; userAgent: string }): Promise<LoginResult> {
    const result = await performUpgradeToAdmin(this.prisma, input);
    return this.createAuthSession({
      userId: result.user.id,
      email: result.user.email,
      role: 'admin',
      roles: result.roles,
      studioId: result.studioId,
      ip: input.ip,
      userAgent: input.userAgent,
    });
  }

  async login(email: string, password: string, ip: string, userAgent: string): Promise<LoginResult> {
    const user = await this.verifyCredentials(email, password);
    const roles = resolveRoles(user);
    const primaryRole = pickPrimaryRole(roles);
    await this.assertCondominoHasUnit({ id: user.id, role: primaryRole });

    const twoFaResult = await this.handle2faIfNeeded(user);
    if (twoFaResult) {
      return twoFaResult;
    }

    const sessionCheck = await this.sessionService.checkSessionLimit(user.id, primaryRole, user.studioId);
    if (!sessionCheck.allowed) {
      return {
        accessToken: '',
        refreshToken: '',
        requiresSessionConfirm: true,
        activeSessions: sessionCheck.sessions,
      };
    }

    await this.notifyIfNewDevice(user, ip, userAgent);

    const session = await this.createAuthSession({
      userId: user.id,
      email: user.email,
      role: primaryRole,
      roles,
      studioId: user.studioId,
      ip,
      userAgent,
    });

    if (roles.length > 1) {
      const choices = await buildRoleChoices(this.prisma, roles, user.studioId);
      return { ...session, requiresRoleChoice: true, roleChoices: choices };
    }
    return session;
  }

  async switchRole(opts: {
    userId: string;
    targetRole: string;
    ip: string;
    userAgent: string;
    currentSessionId: string;
  }): Promise<LoginResult> {
    const user = await this.prisma.client.user.findUnique({ where: { id: opts.userId } });
    if (!user) {
      throw new UnauthorizedException('USER_NOT_FOUND');
    }
    const roles = resolveRoles(user);
    if (!roles.includes(opts.targetRole as User['role'])) {
      throw new UnauthorizedException('FORBIDDEN');
    }
    await this.assertCondominoHasUnit({ id: user.id, role: opts.targetRole });
    await this.sessionService.destroySession(opts.currentSessionId);
    return this.createAuthSession({
      userId: user.id,
      email: user.email,
      role: opts.targetRole,
      roles,
      studioId: user.studioId,
      ip: opts.ip,
      userAgent: opts.userAgent,
    });
  }

  private async notifyIfNewDevice(user: { id: string; email: string }, ip: string, userAgent: string): Promise<void> {
    if (await this.sessionService.isNewDevice(user.id, userAgent)) {
      await sendSecurityAlert(this.emailQueue, user.email, 'Accesso da nuovo dispositivo', {
        ipAddress: ip,
        userAgent,
      });
    }
  }

  async loginConfirm(opts: {
    email: string;
    password: string;
    forceDisconnect: boolean;
    ip: string;
    userAgent: string;
  }): Promise<LoginResult> {
    const user = await this.verifyCredentials(opts.email, opts.password);
    const roles = resolveRoles(user);
    const primaryRole = pickPrimaryRole(roles);
    await this.assertCondominoHasUnit({ id: user.id, role: primaryRole });

    const twoFaResult = await this.handle2faIfNeeded(user);
    if (twoFaResult) {
      return twoFaResult;
    }

    if (opts.forceDisconnect) {
      await this.sessionService.disconnectOldest(user.id);
    }

    await this.notifyIfNewDevice(user, opts.ip, opts.userAgent);

    const session = await this.createAuthSession({
      userId: user.id,
      email: user.email,
      role: primaryRole,
      roles,
      studioId: user.studioId,
      ip: opts.ip,
      userAgent: opts.userAgent,
    });
    if (roles.length > 1) {
      const choices = await buildRoleChoices(this.prisma, roles, user.studioId);
      return { ...session, requiresRoleChoice: true, roleChoices: choices };
    }
    return session;
  }

  private assertCondominoHasUnit(user: { id: string; role: string }): Promise<void> {
    return assertCondominoHasUnit(this.prisma, user);
  }

  private verifyCredentials(email: string, password: string): Promise<User> {
    return verifyUserCredentials(this.prisma, email, password);
  }

  private handle2faIfNeeded(user: {
    id: string;
    email: string;
    totpEnabled: boolean;
    email2faEnabled: boolean;
  }): Promise<LoginResult | null> {
    return handle2faIfNeeded(this.redis, this.emailQueue, user);
  }
  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    return this.tokenService.rotateRefreshToken(refreshToken);
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionService.destroySession(sessionId);
  }

  async forgotPassword(email: string): Promise<void> {
    await startPasswordReset(this.prisma, this.emailQueue, this.appUrl, email);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await completePasswordReset(this.prisma, this.sessionService, token, newPassword);
  }

  async getActivationInfo(token: string): Promise<ActivationInfo> {
    return loadActivationInfo(this.prisma, token);
  }

  async activate(
    token: string,
    password: string,
    session: { ip: string; userAgent: string; consent?: { acceptPrivacyPolicy?: boolean; acceptTerms?: boolean } },
  ): Promise<LoginResult> {
    const user = await this.prisma.client.user.findFirst({ where: { activationToken: token } });
    if (!user) {
      throw new BadRequestException('ACTIVATION_TOKEN_INVALID');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.client.user.update({
      where: { id: user.id },
      data: { passwordHash, activationToken: null, isActive: true },
    });
    await this.saveConsentRecords(user.id, {
      privacyPolicy: session.consent?.acceptPrivacyPolicy ?? false,
      termsOfService: session.consent?.acceptTerms ?? false,
    });
    return this.createAuthSession({
      userId: user.id,
      email: user.email,
      role: user.role,
      studioId: user.studioId,
      ip: session.ip,
      userAgent: session.userAgent,
    });
  }

  async getProfile(userId: string): Promise<Record<string, unknown>> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });
    if (!user) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }
    return user as unknown as Record<string, unknown>;
  }

  async updateProfile(
    userId: string,
    data: { firstName?: string; lastName?: string; phone?: string },
  ): Promise<Record<string, unknown>> {
    await this.prisma.client.user.update({ where: { id: userId }, data });
    return this.getProfile(userId);
  }

  async updatePassword(userId: string, current: string, next: string, sessionId: string): Promise<void> {
    await changePassword({
      prisma: this.prisma,
      emailQueue: this.emailQueue,
      sessionService: this.sessionService,
      userId,
      currentPassword: current,
      newPassword: next,
      currentSessionId: sessionId,
    });
  }

  async saveConsentRecords(
    userId: string,
    consent: { privacyPolicy: boolean; termsOfService: boolean; marketingEmail?: boolean },
  ): Promise<void> {
    await saveConsentRecords(this.prisma, userId, consent);
  }

  async createAuthSession(opts: {
    userId: string;
    email: string;
    role: string;
    roles?: string[];
    studioId: string | null;
    ip: string;
    userAgent: string;
  }): Promise<LoginResult> {
    const sessionId = await this.sessionService.createSession(opts.userId, opts.ip, opts.userAgent);
    const payload: JwtPayload = {
      sub: opts.userId,
      email: opts.email,
      role: opts.role,
      roles: opts.roles ?? [opts.role],
      studioId: opts.studioId,
      sessionId,
    };
    await this.tokenService.storeSessionData(sessionId, payload);
    const tokens = await this.tokenService.generateTokenPair(payload);
    return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  }
}
