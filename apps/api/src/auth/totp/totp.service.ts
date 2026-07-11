import { Injectable, BadRequestException, UnauthorizedException, Inject } from '@nestjs/common';
import { generateSecret, generateURI, verify as otpVerify } from 'otplib';
import * as qrcode from 'qrcode';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS_CLIENT } from '../../redis/redis.module';
import { TokenService } from '../token.service';
import { SessionService } from '../session.service';
import { LoginResult } from '../types';
import { finalizeMultiRoleLogin } from '../auth.login.helpers';
import { pickPrimaryRole, resolveRoles } from '../auth.role.helpers';

interface TotpSetupResult {
  secret: string;
  qrCode: string;
  otpauthUrl: string;
}

@Injectable()
export class TotpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async setupTotp(userId: string): Promise<TotpSetupResult> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new BadRequestException('User not found');
    }
    if (user.totpEnabled) {
      throw new BadRequestException('TOTP already enabled');
    }

    const secret = generateSecret();
    const otpauthUrl = generateURI({ issuer: 'CivicoZero', label: user.email, secret });
    const qrCode = await qrcode.toDataURL(otpauthUrl);

    await this.redis.set(`totp:setup:${userId}`, secret, 'EX', 600);

    return { secret, qrCode, otpauthUrl };
  }

  async verifyTotpSetup(userId: string, code: string): Promise<void> {
    const secret = await this.redis.get(`totp:setup:${userId}`);
    if (!secret) {
      throw new BadRequestException('TOTP setup expired');
    }

    const result = await otpVerify({ token: code, secret });
    if (!result.valid) {
      throw new BadRequestException('TWO_FA_INVALID');
    }

    await this.prisma.client.user.update({
      where: { id: userId },
      data: { totpEnabled: true, totpSecret: secret },
    });

    await this.redis.del(`totp:setup:${userId}`);
  }

  async disableTotp(userId: string, code: string): Promise<void> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });
    if (!user?.totpSecret) {
      throw new BadRequestException('TOTP not enabled');
    }

    const disableResult = await otpVerify({ token: code, secret: user.totpSecret });
    if (!disableResult.valid) {
      throw new BadRequestException('TWO_FA_INVALID');
    }

    await this.prisma.client.user.update({
      where: { id: userId },
      data: { totpEnabled: false, totpSecret: null },
    });
  }

  async verifyLoginTotp(tempToken: string, code: string, ip: string, userAgent: string): Promise<LoginResult> {
    const userId = await this.redis.get(`2fa:pending:${tempToken}`);
    if (!userId) {
      throw new UnauthorizedException('TWO_FA_REQUIRED');
    }

    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });
    if (!user?.totpEnabled || !user.totpSecret) {
      throw new UnauthorizedException('TWO_FA_INVALID');
    }

    const loginResult = await otpVerify({ token: code, secret: user.totpSecret });
    if (!loginResult.valid) {
      throw new UnauthorizedException('TWO_FA_INVALID');
    }

    await this.redis.del(`2fa:pending:${tempToken}`);

    const primaryRole = pickPrimaryRole(resolveRoles(user));
    const sessionCheck = await this.sessionService.checkSessionLimit(userId, primaryRole, user.studioId);
    if (!sessionCheck.allowed) {
      return {
        accessToken: '',
        refreshToken: '',
        requiresSessionConfirm: true,
        activeSessions: sessionCheck.sessions,
      };
    }

    const result = await finalizeMultiRoleLogin(
      { prisma: this.prisma, tokenService: this.tokenService, sessionService: this.sessionService },
      user,
      { ip, userAgent },
    );
    return { ...result, requires2FA: false };
  }

  async toggleEmail2fa(userId: string, enabled: boolean): Promise<void> {
    await this.prisma.client.user.update({
      where: { id: userId },
      data: { email2faEnabled: enabled },
    });
  }

  async verifyLoginEmail2fa(tempToken: string, code: string, ip: string, userAgent: string): Promise<LoginResult> {
    const userId = await this.redis.get(`2fa:pending:${tempToken}`);
    if (!userId) {
      throw new UnauthorizedException('TWO_FA_REQUIRED');
    }

    const expectedCode = await this.redis.get(`email2fa:code:${tempToken}`);
    if (!expectedCode || expectedCode !== code) {
      throw new UnauthorizedException('TWO_FA_INVALID');
    }

    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
    });
    if (!user?.email2faEnabled) {
      throw new UnauthorizedException('TWO_FA_INVALID');
    }

    await this.redis.del(`2fa:pending:${tempToken}`);
    await this.redis.del(`email2fa:code:${tempToken}`);

    const primaryRole = pickPrimaryRole(resolveRoles(user));
    const sessionCheck = await this.sessionService.checkSessionLimit(userId, primaryRole, user.studioId);
    if (!sessionCheck.allowed) {
      return {
        accessToken: '',
        refreshToken: '',
        requiresSessionConfirm: true,
        activeSessions: sessionCheck.sessions,
      };
    }

    const result = await finalizeMultiRoleLogin(
      { prisma: this.prisma, tokenService: this.tokenService, sessionService: this.sessionService },
      user,
      { ip, userAgent },
    );
    return { ...result, requires2FA: false };
  }
}
