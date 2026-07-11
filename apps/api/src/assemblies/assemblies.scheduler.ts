import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { notifyAssemblyCondomino } from './assemblies.notifications';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = [7, 1] as const;

@Injectable()
export class AssembliesScheduler {
  private readonly logger = new Logger(AssembliesScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  @Cron(process.env.ASSEMBLY_REMINDER_CRON || '0 9 * * *')
  async sendReminders(): Promise<void> {
    for (const days of REMINDER_DAYS) {
      await this.sendRemindersForWindow(days);
    }
  }

  private async sendRemindersForWindow(days: number): Promise<void> {
    const windowStart = new Date(Date.now() + days * MS_PER_DAY);
    windowStart.setHours(0, 0, 0, 0);
    const windowEnd = new Date(windowStart.getTime() + MS_PER_DAY);

    const assemblies = await this.prisma.client.assembly.findMany({
      where: {
        status: 'convocata',
        date: { gte: windowStart, lt: windowEnd },
      },
      include: {
        participants: { select: { condominoId: true } },
        building: { select: { studioId: true, name: true } },
      },
    });

    for (const assembly of assemblies) {
      await this.sendRemindersForAssembly(assembly, days);
    }
  }

  private async sendRemindersForAssembly(
    assembly: {
      id: string;
      title: string;
      date: Date;
      time: string;
      location: string;
      building: { studioId: string; name: string };
      participants: { condominoId: string }[];
    },
    days: number,
  ): Promise<void> {
    const dateLabel = assembly.date.toLocaleDateString('it-IT');
    const title =
      days === 1
        ? `Promemoria: l'assemblea si svolge domani (${dateLabel})`
        : `Promemoria: l'assemblea si svolge tra ${String(days)} giorni (${dateLabel})`;
    const body = `Ricorda che l'assemblea "${assembly.title}" di ${assembly.building.name} si svolgera il ${dateLabel} alle ore ${assembly.time} presso ${assembly.location}.`;
    const templateSlug = `assembly_reminder_${String(days)}d`;

    let sent = 0;
    let skipped = 0;
    for (const participant of assembly.participants) {
      const condomino = await this.prisma.client.condomino.findUnique({
        where: { id: participant.condominoId },
        select: { user: { select: { id: true } } },
      });
      const recipientUserId = condomino?.user.id;
      if (recipientUserId) {
        const existing = await this.prisma.client.emailJob.findFirst({
          where: {
            entityType: 'assembly',
            entityId: assembly.id,
            templateSlug,
            recipientUserId,
            status: { in: ['queued', 'processing', 'sent'] },
          },
          select: { id: true },
        });
        if (existing) {
          skipped += 1;
          continue;
        }
      }
      await notifyAssemblyCondomino({
        prisma: this.prisma,
        transactionalEmail: this.transactionalEmail,
        assemblyId: assembly.id,
        targetCondominoId: participant.condominoId,
        studioId: assembly.building.studioId,
        title,
        body,
        templateSlug,
      });
      sent += 1;
    }
    this.logger.log(
      `Sent ${String(days)}gg reminder for assembly ${assembly.id} (sent=${String(sent)}, skipped=${String(skipped)})`,
    );
  }
}
