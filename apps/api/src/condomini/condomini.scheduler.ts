import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { CondominiService } from './condomini.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderCondominoStale } from '../email/templates/render';
import { PrismaService } from '../prisma/prisma.service';

interface StaleEntry {
  user: { firstName: string; lastName: string; email: string };
  unitCondomini: Array<{ unit: { building: { studioId: string } } }>;
}

@Injectable()
export class CondominiScheduler {
  constructor(
    private readonly condominiService: CondominiService,
    private readonly emailQueue: EmailQueueService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  @Cron(process.env.STALE_CHECK_CRON || '0 8 * * 1')
  async handleStaleCheck(): Promise<void> {
    const enabled = this.config.get<string>('STALE_CHECK_ENABLED') ?? 'true';
    if (enabled === 'false') {
      return;
    }

    const thresholdDays = Number(this.config.get<string>('STALE_THRESHOLD_DAYS') ?? '60');
    const staleCondomini = await this.condominiService.findStale(thresholdDays);
    if (staleCondomini.length === 0) {
      return;
    }

    const grouped = this.groupByStudio(staleCondomini as StaleEntry[]);
    for (const [studioId, entries] of Object.entries(grouped)) {
      await this.sendDigest(studioId, entries, thresholdDays);
    }
  }

  private groupByStudio(items: StaleEntry[]): Record<string, StaleEntry[]> {
    const map: Record<string, StaleEntry[]> = {};
    for (const item of items) {
      const sid = item.unitCondomini[0]?.unit.building.studioId;
      if (!sid) {
        continue;
      }
      if (!map[sid]) {
        map[sid] = [];
      }
      map[sid].push(item);
    }
    return map;
  }

  private async sendDigest(studioId: string, entries: StaleEntry[], thresholdDays: number): Promise<void> {
    const admin = await this.findStudioAdmin(studioId);
    if (!admin) {
      return;
    }

    const html = await renderCondominoStale({
      thresholdDays,
      entries: entries.map((e) => ({
        firstName: e.user.firstName,
        lastName: e.user.lastName,
        email: e.user.email,
      })),
    });

    await this.emailQueue.enqueue({
      to: admin.email,
      subject: 'Promemoria aggiornamento dati condominiali',
      html,
      studioId,
      templateSlug: 'condomino_stale',
    });
  }

  private async findStudioAdmin(studioId: string): Promise<{ email: string } | null> {
    return this.prisma.client.user.findFirst({
      where: { studioId, role: 'admin', isActive: true },
      select: { email: true },
    });
  }
}
