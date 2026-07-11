import { Injectable, Inject, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import Redis from 'ioredis';
import { randomUUID as uuid } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { TokenService } from './token.service';

interface SessionInfo {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: Date;
  lastActive: Date;
  current: boolean;
}

interface SessionLimitResult {
  allowed: boolean;
  sessions?: SessionInfo[];
}

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async createSession(userId: string, ip: string, userAgent: string): Promise<string> {
    const sessionId = uuid();
    const token = uuid();

    await this.prisma.client.session.create({
      data: { id: sessionId, userId, ip, userAgent, token },
    });

    return sessionId;
  }

  async isNewDevice(userId: string, userAgent: string): Promise<boolean> {
    const sameUa = await this.prisma.client.session.findFirst({ where: { userId, userAgent } });
    if (sameUa) {
      return false;
    }
    const anySession = await this.prisma.client.session.findFirst({ where: { userId } });
    return anySession !== null;
  }

  async checkSessionLimit(userId: string, role: string, studioId: string | null): Promise<SessionLimitResult> {
    const maxSessions = await this.getMaxSessions(role, studioId);
    if (maxSessions === 0) {
      return { allowed: true };
    }

    const activeSessions = await this.prisma.client.session.findMany({
      where: { userId },
      orderBy: { lastActive: 'desc' },
    });

    if (activeSessions.length < maxSessions) {
      return { allowed: true };
    }

    return {
      allowed: false,
      sessions: activeSessions.map((s) => ({
        id: s.id,
        ip: s.ip,
        userAgent: s.userAgent,
        createdAt: s.createdAt,
        lastActive: s.lastActive,
        current: false,
      })),
    };
  }

  async disconnectOldest(userId: string): Promise<void> {
    const oldest = await this.prisma.client.$transaction(async (tx) => {
      const session = await tx.session.findFirst({
        where: { userId },
        orderBy: { lastActive: 'asc' },
      });
      if (session) {
        await tx.session.delete({ where: { id: session.id } });
      }
      return session;
    });
    if (oldest) {
      await this.tokenService.revokeSession(oldest.id);
    }
  }

  async destroySession(sessionId: string): Promise<void> {
    await this.tokenService.revokeSession(sessionId);
    try {
      await this.prisma.client.session.delete({
        where: { id: sessionId },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return;
      }
      this.logger.error(`Failed to delete session ${sessionId}`, (error as Error).stack);
      throw error;
    }
  }

  async destroyAllSessions(userId: string, exceptSessionId?: string): Promise<void> {
    const sessions = await this.prisma.client.session.findMany({
      where: { userId },
    });

    for (const session of sessions) {
      if (session.id !== exceptSessionId) {
        await this.destroySession(session.id);
      }
    }
  }

  async getUserSessions(userId: string, currentSessionId: string): Promise<SessionInfo[]> {
    const sessions = await this.prisma.client.session.findMany({
      where: { userId },
      orderBy: { lastActive: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      ip: s.ip,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      lastActive: s.lastActive,
      current: s.id === currentSessionId,
    }));
  }

  async updateLastActive(sessionId: string): Promise<void> {
    try {
      await this.prisma.client.session.update({
        where: { id: sessionId },
        data: { lastActive: new Date() },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return;
      }
      this.logger.error(`Failed to update last active for session ${sessionId}`, (error as Error).stack);
      throw error;
    }
  }

  private async getMaxSessions(role: string, studioId: string | null): Promise<number> {
    if (role === 'superuser') {
      return 2;
    }
    if (role === 'condomino') {
      return 5;
    }
    if (!studioId) {
      return 3;
    }

    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { maxSessions: true } } },
    });

    return studio?.plan.maxSessions ?? 3;
  }
}
