import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { type Readable } from 'node:stream';
import { GenerateConvocationDto, GenerateMinutesDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { EmailQueueService } from '../email/email-queue.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveAssembly } from './assemblies.access';
import { AssemblyRecord } from './assemblies.mappers';
import { AssembliesPdfService, ConvocationData, MinutesData } from './assemblies.pdf.service';
import { assembleMinutesData } from './assemblies.minutes.helpers';
import { renderAssemblyConvocation, renderAssemblyMinutes } from '../email/templates/render';

export interface AssemblyEmailDeliveryDto {
  id: string;
  recipientEmail: string;
  templateSlug: string;
  status: string;
  attempts: number;
  sentAt: string | null;
  lastError: string | null;
  createdAt: string;
}

// the minutes report the date the assembly was actually held; fall back to the scheduled date for legacy records
function minutesDate(a: AssemblyRecord): Date {
  return a.heldDate ?? a.date;
}

@Injectable()
export class AssembliesDocumentsService {
  private readonly portalUrl: string = process.env.APP_URL ?? '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly pdfService: AssembliesPdfService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async buildMinutesDataPublic(assembly: AssemblyRecord): Promise<MinutesData> {
    return assembleMinutesData(this.prisma, assembly);
  }

  formatContextPublic(building: unknown): {
    studio: { name: string };
    building: { name: string; address: string; city: string; cap: string };
  } {
    return this.formatContext(building);
  }

  async listEmailDeliveries(id: string, user: AuthenticatedUser): Promise<AssemblyEmailDeliveryDto[]> {
    await resolveAssembly(this.prisma, id, user);
    const jobs = await this.prisma.client.emailJob.findMany({
      where: { entityType: 'assembly', entityId: id },
      orderBy: { createdAt: 'desc' },
    });
    return jobs.map((j) => ({
      id: j.id,
      recipientEmail: j.recipientEmail,
      templateSlug: j.templateSlug,
      status: j.status,
      attempts: j.attempts,
      sentAt: j.sentAt?.toISOString() ?? null,
      lastError: j.lastError ?? null,
      createdAt: j.createdAt.toISOString(),
    }));
  }

  async retryEmailDelivery(id: string, jobId: string, user: AuthenticatedUser): Promise<{ message: string }> {
    await resolveAssembly(this.prisma, id, user);
    const job = await this.prisma.client.emailJob.findUnique({ where: { id: jobId } });
    if (!job || job.entityType !== 'assembly' || job.entityId !== id) {
      throw new NotFoundException('JOB_NOT_FOUND');
    }
    if (job.status !== 'failed' && job.status !== 'dead') {
      throw new BadRequestException('JOB_NOT_RETRYABLE');
    }
    await this.emailQueue.retryJob(jobId);
    return { message: 'Job requeued' };
  }

  async generateConvocationPdf(id: string, user: AuthenticatedUser, dto: GenerateConvocationDto): Promise<Readable> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    if (assembly.status !== 'convocata' && assembly.status !== 'bozza') {
      throw new ConflictException('INVALID_STATUS');
    }

    const { studio, building } = await this.loadContext(assembly);
    const data: ConvocationData = {
      title: assembly.title,
      assemblyType: assembly.type,
      date: assembly.date.toISOString(),
      time: assembly.time,
      endTime: assembly.endTime ?? undefined,
      location: assembly.location,
      firstCall: assembly.firstCall?.toISOString(),
      secondCall: assembly.secondCall?.toISOString(),
      agendaItems: (assembly.agendaItems ?? []).map((a) => ({
        order: a.order,
        title: a.title,
        description: a.description,
      })),
      customText: dto.customText,
    };

    return this.pdfService.generateConvocation(studio, building, data);
  }

  async sendConvocation(id: string, user: AuthenticatedUser, dto: GenerateConvocationDto): Promise<void> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    if (assembly.status !== 'convocata') {
      throw new ConflictException('NOT_CONVOKED');
    }

    const participants = assembly.participants ?? [];
    if (participants.length === 0) {
      throw new BadRequestException('ASSEMBLY_NO_PARTICIPANTS');
    }
    const condominoIds = participants.map((p) => p.condominoId);
    const condomini = await this.prisma.client.condomino.findMany({
      where: { id: { in: condominoIds } },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });

    const agendaTitles = (assembly.agendaItems ?? []).map((a) => a.title);
    const assemblyDate = new Date(assembly.date).toLocaleDateString('it-IT');
    const time = assembly.time;
    const firstCallFormatted = assembly.firstCall
      ? `${new Date(assembly.firstCall).toLocaleDateString('it-IT')} alle ${time}`
      : undefined;
    const secondCallFormatted = assembly.secondCall
      ? `${new Date(assembly.secondCall).toLocaleDateString('it-IT')} alle ${time}`
      : undefined;

    for (const c of condomini) {
      if (!c.user.email) {
        continue;
      }
      await this.transactionalEmail.send({
        to: c.user.email,
        userId: c.user.id,
        notificationType: 'assembly',
        studioId: assembly.building?.studioId,
        subject: `Convocazione assemblea: ${assembly.title}`,
        templateSlug: 'assembly_convocation',
        entityType: 'assembly',
        entityId: assembly.id,
        render: ({ studioInfo, unsubscribeUrl }) =>
          renderAssemblyConvocation({
            condominoName: `${c.user.firstName} ${c.user.lastName}`,
            assemblyTitle: assembly.title,
            assemblyDate,
            assemblyTime: assembly.endTime ? `${assembly.time} - ${assembly.endTime}` : assembly.time,
            location: assembly.location,
            firstCall: firstCallFormatted,
            secondCall: secondCallFormatted,
            buildingName: assembly.building?.name ?? '',
            agendaItems: agendaTitles,
            customText: dto.customText,
            portalUrl: `${this.portalUrl}/connect/assemblee/${assembly.id}`,
            unsubscribeUrl,
            studioInfo,
          }),
      });
    }
  }

  async generateMinutesPdf(id: string, user: AuthenticatedUser, dto: GenerateMinutesDto): Promise<Readable> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    if (assembly.status !== 'conclusa') {
      throw new ConflictException('NOT_CONCLUDED');
    }

    const { studio, building } = await this.loadContext(assembly);
    const data: MinutesData = await assembleMinutesData(this.prisma, assembly, dto.customText);

    return this.pdfService.generateMinutes(studio, building, data, id);
  }

  async sendMinutes(
    id: string,
    user: AuthenticatedUser,
    dto: GenerateMinutesDto,
  ): Promise<{ sent: number; skipped: number }> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    if (assembly.status !== 'conclusa') {
      throw new ConflictException('NOT_CONCLUDED');
    }
    // the minutes communication starts the 30-day challenge term (art. 1137 c.c.): it is a
    // single dated act, so a second send is blocked to avoid ambiguity on that deadline.
    if (assembly.minutesSentAt) {
      throw new ConflictException('MINUTES_ALREADY_SENT');
    }

    const participants = assembly.participants ?? [];
    if (participants.length === 0) {
      throw new BadRequestException('ASSEMBLY_NO_PARTICIPANTS');
    }
    const condominoIds = participants.map((p) => p.condominoId);
    const condomini = await this.prisma.client.condomino.findMany({
      where: { id: { in: condominoIds } },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });

    const assemblyDate = minutesDate(assembly).toLocaleDateString('it-IT');
    const resolutions = (assembly.resolutions ?? []).map((r) => ({
      title: r.title,
      approved: r.approved,
    }));

    // attach the verbale PDF to every email: clients want the document, not only the portal link
    const { studio, building } = await this.loadContext(assembly);
    const minutesData = await assembleMinutesData(this.prisma, assembly, dto.customText);
    const pdfBuffer = await this.pdfService.generateMinutesBuffer(studio, building, minutesData, id);
    const minutesAttachment = {
      filename: `Verbale ${assembly.title}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf',
    };

    const jobs = await Promise.all(
      condomini.map((c) =>
        c.user.email
          ? this.transactionalEmail.send({
              to: c.user.email,
              userId: c.user.id,
              notificationType: 'assembly',
              studioId: assembly.building?.studioId,
              subject: `Verbale assemblea: ${assembly.title}`,
              templateSlug: 'assembly_minutes',
              entityType: 'assembly',
              entityId: assembly.id,
              attachments: [minutesAttachment],
              render: ({ studioInfo, unsubscribeUrl }) =>
                renderAssemblyMinutes({
                  condominoName: `${c.user.firstName} ${c.user.lastName}`,
                  assemblyTitle: assembly.title,
                  assemblyDate,
                  buildingName: assembly.building?.name ?? '',
                  resolutions,
                  includeResolutions: dto.includeResolutions,
                  customText: dto.customText,
                  portalUrl: `${this.portalUrl}/connect/assemblee/${assembly.id}`,
                  unsubscribeUrl,
                  studioInfo,
                }),
            })
          : Promise.resolve(null),
      ),
    );
    // count only emails that actually went out (send returns null when the recipient opted out)
    const sent = jobs.filter(Boolean).length;
    const skipped = jobs.length - sent;
    // do not lock the minutes (art. 1137 term) if nothing actually went out, or the resend stays blocked forever
    if (sent === 0) {
      throw new BadRequestException('ASSEMBLY_NO_EMAIL_RECIPIENTS');
    }
    await this.prisma.client.assembly.update({ where: { id }, data: { minutesSentAt: new Date() } });
    return { sent, skipped };
  }

  private async loadContext(assembly: AssemblyRecord): Promise<{
    studio: { name: string };
    building: { name: string; address: string; city: string; cap: string };
  }> {
    const result = await this.prisma.client.building.findUnique({
      where: { id: assembly.buildingId },
      include: { studio: { select: { name: true } } },
    });
    return this.formatContext(result);
  }

  private formatContext(result: unknown): {
    studio: { name: string };
    building: { name: string; address: string; city: string; cap: string };
  } {
    const empty = { studio: { name: '' }, building: { name: '', address: '', city: '', cap: '' } };
    if (!result) {
      return empty;
    }
    const b = result as { name: string; address: string; city: string; cap: string; studio: { name: string } };
    return {
      studio: { name: b.studio.name },
      building: { name: b.name, address: b.address, city: b.city, cap: b.cap },
    };
  }
}
