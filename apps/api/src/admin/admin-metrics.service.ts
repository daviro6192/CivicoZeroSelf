import * as os from 'node:os';
import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { SystemMetricsResponseDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { STORAGE_SERVICE, type StorageService } from '../documents/storage/storage.service';

@Injectable()
export class AdminMetricsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async getSystemMetrics(): Promise<SystemMetricsResponseDto> {
    const [dbStatus, redisStatus, garageStatus] = await Promise.all([
      this.checkDb(),
      this.checkRedis(),
      this.checkGarage(),
    ]);
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const cpus = os.cpus().length;
    const loadAvg = os.loadavg()[0] ?? 0;

    const dto = new SystemMetricsResponseDto();
    dto.cpuUsage = cpus > 0 ? Math.min(100, (loadAvg / cpus) * 100) : 0;
    dto.ramUsage = totalMem > 0 ? ((totalMem - freeMem) / totalMem) * 100 : 0;
    dto.diskUsage = 0;
    dto.uptime = Math.floor(process.uptime());
    dto.dbStatus = dbStatus;
    dto.redisStatus = redisStatus;
    dto.garageStatus = garageStatus;
    dto.appVersion = process.env.npm_package_version ?? 'unknown';
    dto.lastDeploy = process.env.LAST_DEPLOY_AT;
    return dto;
  }

  private async checkDb(): Promise<string> {
    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
      return 'connected';
    } catch {
      return 'disconnected';
    }
  }

  private async checkRedis(): Promise<string> {
    try {
      const pong: string = await this.redis.ping();
      return pong.toUpperCase() === 'PONG' ? 'connected' : 'degraded';
    } catch {
      return 'disconnected';
    }
  }

  private async checkGarage(): Promise<string> {
    try {
      await this.storage.exists('__health_probe__');
      return 'connected';
    } catch {
      return 'disconnected';
    }
  }
}
