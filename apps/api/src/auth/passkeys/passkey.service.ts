import { Injectable, BadRequestException, Inject, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type RegistrationResponseJSON,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
} from '@simplewebauthn/server';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth.service';
import { REDIS_CLIENT } from '../../redis/redis.module';
import { LoginResult } from '../types';
import { buildRoleChoices, pickPrimaryRole, resolveRoles } from '../auth.role.helpers';

interface PasskeyInfo {
  id: string;
  name: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: Date;
}

@Injectable()
export class PasskeyService {
  private readonly rpName: string;
  private readonly rpId: string;
  private readonly origin: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly authService: AuthService,
  ) {
    this.rpName = 'CivicoZero';
    this.rpId = this.config.get<string>('PASSKEY_RP_ID') || 'localhost';
    this.origin = this.config.get<string>('PASSKEY_ORIGIN') || 'http://localhost:3001';
  }

  async listPasskeys(userId: string): Promise<PasskeyInfo[]> {
    const passkeys = await this.prisma.client.passkey.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return passkeys.map((p) => ({
      id: p.id,
      name: p.name,
      deviceType: p.deviceType,
      backedUp: p.backedUp,
      createdAt: p.createdAt,
    }));
  }

  async generateRegistration(userId: string, email: string): Promise<Record<string, unknown>> {
    const existingPasskeys = await this.prisma.client.passkey.findMany({
      where: { userId },
    });

    const options = await generateRegistrationOptions({
      rpName: this.rpName,
      rpID: this.rpId,
      userName: email,
      userDisplayName: email,
      attestationType: 'none',
      excludeCredentials: existingPasskeys.map((p) => ({
        id: p.credentialId,
        transports: p.transports as AuthenticatorTransportFuture[],
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    await this.redis.set(`passkey:challenge:${userId}`, options.challenge, 'EX', 300);

    const result = { ...(options as unknown as Record<string, unknown>) };
    delete result.hints;
    return result;
  }

  async verifyRegistration(userId: string, response: RegistrationResponseJSON, name: string): Promise<PasskeyInfo> {
    const challenge = await this.redis.get(`passkey:challenge:${userId}`);
    if (!challenge) {
      throw new BadRequestException('Challenge expired');
    }

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpId,
    });

    if (!verification.verified) {
      throw new BadRequestException('Passkey verification failed');
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

    const passkey = await this.prisma.client.passkey.create({
      data: {
        userId,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey),
        counter: BigInt(credential.counter),
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
        transports: (credential.transports ?? []) as string[],
        name,
      },
    });

    await this.redis.del(`passkey:challenge:${userId}`);

    return {
      id: passkey.id,
      name: passkey.name,
      deviceType: passkey.deviceType,
      backedUp: passkey.backedUp,
      createdAt: passkey.createdAt,
    };
  }

  async deletePasskey(userId: string, passkeyId: string): Promise<void> {
    const passkey = await this.prisma.client.passkey.findUnique({
      where: { id: passkeyId },
    });
    if (!passkey || passkey.userId !== userId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    await this.prisma.client.passkey.delete({
      where: { id: passkeyId },
    });
  }

  async generateLoginOptions(email?: string): Promise<Record<string, unknown>> {
    if (email) {
      return this.generateLoginOptionsForUser(email);
    }
    return this.generateDiscoverableLoginOptions();
  }

  private async generateLoginOptionsForUser(email: string): Promise<Record<string, unknown>> {
    const user = await this.prisma.client.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }
    const passkeys = await this.prisma.client.passkey.findMany({ where: { userId: user.id } });
    if (passkeys.length === 0) {
      throw new BadRequestException('NO_PASSKEYS_REGISTERED');
    }
    const options = await generateAuthenticationOptions({
      rpID: this.rpId,
      allowCredentials: passkeys.map((p) => ({
        id: p.credentialId,
        transports: p.transports as AuthenticatorTransportFuture[],
      })),
      userVerification: 'preferred',
    });
    await this.redis.set(`passkey:auth:${user.id}`, options.challenge, 'EX', 300);
    return { ...(options as unknown as Record<string, unknown>), userId: user.id };
  }

  private async generateDiscoverableLoginOptions(): Promise<Record<string, unknown>> {
    const options = await generateAuthenticationOptions({
      rpID: this.rpId,
      userVerification: 'preferred',
    });
    await this.redis.set(`passkey:auth:discoverable`, options.challenge, 'EX', 300);
    return options as unknown as Record<string, unknown>;
  }

  async verifyLogin(
    body: { response: AuthenticationResponseJSON; userId?: string },
    ip: string,
    userAgent: string,
  ): Promise<LoginResult> {
    const passkey = await this.prisma.client.passkey.findUnique({
      where: { credentialId: body.response.id },
    });
    if (!passkey) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    const resolvedUserId = body.userId ?? passkey.userId;
    const challengeKey = body.userId ? `passkey:auth:${body.userId}` : 'passkey:auth:discoverable';
    const challenge = await this.redis.get(challengeKey);
    if (!challenge) {
      throw new BadRequestException('Challenge expired');
    }

    if (passkey.userId !== resolvedUserId) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    const verification = await verifyAuthenticationResponse({
      response: body.response,
      expectedChallenge: challenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpId,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: passkey.transports as AuthenticatorTransportFuture[],
      },
    });

    if (!verification.verified) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    await this.prisma.client.passkey.update({
      where: { id: passkey.id },
      data: { counter: BigInt(verification.authenticationInfo.newCounter) },
    });

    await this.redis.del(challengeKey);

    const user = await this.prisma.client.user.findUnique({
      where: { id: resolvedUserId },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    const roles = resolveRoles(user);
    const primaryRole = pickPrimaryRole(roles);
    const session = await this.authService.createAuthSession({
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
}
