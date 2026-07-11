import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { randomUUID as uuid } from 'crypto';
import { REDIS_CLIENT } from '../redis/redis.module';
import { JwtPayload } from './types';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface RefreshData {
  userId: string;
  sessionId: string;
  familyId: string;
}

@Injectable()
export class TokenService {
  private readonly refreshExpiresIn: number;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    this.refreshExpiresIn = this.parseExpiry(this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d');
  }

  async generateTokenPair(payload: Omit<JwtPayload, 'iat' | 'exp'>): Promise<TokenPair> {
    const accessToken = this.jwt.sign(payload);
    const refreshToken = uuid();
    const familyId = uuid();

    await this.storeRefreshToken(refreshToken, {
      userId: payload.sub,
      sessionId: payload.sessionId,
      familyId,
    });

    return { accessToken, refreshToken };
  }

  async rotateRefreshToken(oldToken: string): Promise<TokenPair & { payload: JwtPayload }> {
    const data = await this.getRefreshData(oldToken);
    if (!data) {
      throw new UnauthorizedException('REFRESH_TOKEN_INVALID');
    }

    const isUsed = await this.redis.get(`refresh:used:${oldToken}`);
    if (isUsed) {
      await this.revokeFamily(data.familyId);
      throw new UnauthorizedException('REFRESH_TOKEN_REUSED');
    }

    await this.markRefreshUsed(oldToken);

    const session = await this.redis.get(`session:data:${data.sessionId}`);
    if (!session) {
      throw new UnauthorizedException('Session expired');
    }

    let sessionData: JwtPayload;
    try {
      sessionData = JSON.parse(session) as JwtPayload;
    } catch {
      await this.redis.del(`session:data:${data.sessionId}`);
      throw new UnauthorizedException('SESSION_DATA_CORRUPTED');
    }

    const newRefreshToken = uuid();

    await this.storeRefreshToken(newRefreshToken, {
      userId: data.userId,
      sessionId: data.sessionId,
      familyId: data.familyId,
    });

    const payload: JwtPayload = {
      sub: sessionData.sub,
      email: sessionData.email,
      role: sessionData.role,
      studioId: sessionData.studioId,
      sessionId: data.sessionId,
    };

    const accessToken = this.jwt.sign(payload);

    return { accessToken, refreshToken: newRefreshToken, payload };
  }

  async revokeSession(sessionId: string): Promise<void> {
    const ttl = this.parseExpiry(this.config.get<string>('JWT_EXPIRES_IN') ?? '15m');
    await this.redis.set(`session:blacklist:${sessionId}`, '1', 'EX', ttl);
    await this.redis.del(`session:data:${sessionId}`);
  }

  async storeSessionData(sessionId: string, payload: JwtPayload): Promise<void> {
    await this.redis.set(`session:data:${sessionId}`, JSON.stringify(payload), 'EX', this.refreshExpiresIn);
  }

  private async storeRefreshToken(token: string, data: RefreshData): Promise<void> {
    const familyKey = `refresh:family:${data.familyId}`;
    await this.redis.set(`refresh:${token}`, JSON.stringify(data), 'EX', this.refreshExpiresIn);
    await this.redis.sadd(familyKey, token);
    await this.redis.expire(familyKey, this.refreshExpiresIn);
  }

  private async getRefreshData(token: string): Promise<RefreshData | null> {
    const raw = await this.redis.get(`refresh:${token}`);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as RefreshData;
    } catch {
      await this.redis.del(`refresh:${token}`);
      return null;
    }
  }

  private async markRefreshUsed(token: string): Promise<void> {
    await this.redis.set(`refresh:used:${token}`, '1', 'EX', this.refreshExpiresIn);
    await this.redis.del(`refresh:${token}`);
  }

  private async revokeFamily(familyId: string): Promise<void> {
    const familyKey = `refresh:family:${familyId}`;
    const tokens = await this.redis.smembers(familyKey);

    for (const token of tokens) {
      const raw = await this.redis.get(`refresh:${token}`);
      if (raw) {
        let data: RefreshData;
        try {
          data = JSON.parse(raw) as RefreshData;
        } catch {
          await this.redis.del(`refresh:${token}`);
          continue;
        }
        await this.revokeSession(data.sessionId);
      }
      await this.redis.del(`refresh:${token}`);
    }

    await this.redis.del(familyKey);
  }

  private parseExpiry(value: string): number {
    const match = /^(\d+)([smhd])$/.exec(value);
    if (!match?.[1] || !match[2]) {
      return 900;
    }
    const num = parseInt(match[1], 10);
    const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
    return num * (multipliers[match[2]] ?? 60);
  }
}
