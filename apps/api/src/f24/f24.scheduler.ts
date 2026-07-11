import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { F24StateService } from './f24-state.service';
import { todayUtc } from './f24.helpers';

// Daily scan: on the due date (e.g. the 16th) every unpaid f24 triggers an
// in-app alert to the studio admins; the web banner stays on until paid.
@Injectable()
export class F24Scheduler {
  private readonly logger = new Logger(F24Scheduler.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly stateService: F24StateService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async handleDeadlineAlerts(): Promise<void> {
    const enabled = this.config.get<string>('F24_CRON_ENABLED') ?? 'true';
    if (enabled === 'false') {
      return;
    }
    const due = await this.prisma.client.f24Model.findMany({
      where: { state: { not: 'paid' }, dueDate: todayUtc() },
      include: { building: { select: { id: true, name: true, studioId: true } } },
    });
    for (const f24 of due) {
      try {
        await this.stateService.notifyStudioAdmins(f24.building.studioId, {
          type: 'payment',
          title: 'F24 in scadenza oggi',
          body: `L'F24 di ${f24.building.name} da ${Number(f24.totalAmount).toFixed(2)} euro scade oggi e non risulta pagato.`,
          link: `/studio/finanze?tab=f24&buildingId=${f24.building.id}`,
        });
      } catch (err) {
        this.logger.error(`F24 deadline alert failed for ${f24.id}`, err instanceof Error ? err.stack : undefined);
      }
    }
  }
}
