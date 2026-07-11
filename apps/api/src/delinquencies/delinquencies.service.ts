import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import {
  DelinquencyResponseDto,
  DelinquencySummaryDto,
  ListDelinquenciesQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  NON_TENANT_TITOLI,
} from '@civicozero/shared';
import { DelinquencyStatus, Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { aggregateCondominoDelinquency, RateForDelinquency } from './delinquencies.helpers';
import { DelinquencyRecord, mapToResponse } from './delinquencies.mappers';
import { renderDelinquencyReminder } from '../email/templates/render';

const DELINQUENCY_INCLUDE = {
  condomino: {
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  },
  building: { select: { id: true, name: true, studioId: true } },
} as const;

@Injectable()
export class DelinquenciesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async list(
    studioId: string,
    query: ListDelinquenciesQueryDto,
  ): Promise<PaginatedResponseDto<DelinquencyResponseDto>> {
    const where = this.buildWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.delinquency.findMany({
        where,
        include: DELINQUENCY_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ totalOwed: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.client.delinquency.count({ where }),
    ]);
    const data = items.map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<DelinquencyResponseDto>;
  }

  async get(id: string, studioId: string): Promise<DelinquencyResponseDto> {
    const record = await this.resolve(id, studioId);
    return mapToResponse(record);
  }

  async getSummary(studioId: string): Promise<DelinquencySummaryDto[]> {
    const buildingWhere = { studioId, isActive: true };

    const [buildings, totals, criticals] = await Promise.all([
      this.prisma.client.building.findMany({
        where: buildingWhere,
        select: { id: true, name: true, delinquencyTotal: true },
      }),
      this.prisma.client.delinquency.groupBy({
        by: ['buildingId'],
        where: { building: buildingWhere },
        _sum: { totalOwed: true },
        _count: { id: true },
      }),
      this.prisma.client.delinquency.groupBy({
        by: ['buildingId'],
        where: { building: buildingWhere, status: 'critical' },
        _count: { id: true },
      }),
    ]);

    const totalMap = new Map(totals.map((t) => [t.buildingId, t]));
    const criticalMap = new Map(criticals.map((c) => [c.buildingId, c._count.id]));

    return buildings.map((b) => {
      const agg = totalMap.get(b.id);
      const recordsTotal = Number(agg?._sum.totalOwed ?? 0);
      const cachedTotal = Number(b.delinquencyTotal);
      const dto = new DelinquencySummaryDto();
      dto.buildingId = b.id;
      dto.buildingName = b.name;
      dto.totalAmount = Math.max(recordsTotal, cachedTotal);
      dto.delinquentCount = agg?._count.id ?? 0;
      dto.criticalCount = criticalMap.get(b.id) ?? 0;
      return dto;
    });
  }

  async recomputeForCondomino(condominoId: string, buildingId: string, today: Date = new Date()): Promise<void> {
    await this.upsertOrDeleteDelinquency(condominoId, buildingId, today);
    await this.syncBuildingDelinquencyTotal(buildingId);
  }

  async recomputeForBuilding(buildingId: string, today: Date = new Date()): Promise<void> {
    const condomini = await this.prisma.client.condomino.findMany({
      where: { buildingId, isActive: true },
      select: { id: true },
    });
    await Promise.all(condomini.map((c) => this.upsertOrDeleteDelinquency(c.id, buildingId, today)));
    await this.syncBuildingDelinquencyTotal(buildingId);
  }

  async listActiveBuildings(): Promise<{ id: string; studioId: string }[]> {
    return this.prisma.client.building.findMany({
      where: { isActive: true },
      select: { id: true, studioId: true },
    });
  }

  async recomputeAll(today: Date = new Date()): Promise<void> {
    const buildings = await this.prisma.client.building.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    for (const b of buildings) {
      await this.recomputeForBuilding(b.id, today);
    }
  }

  async notify(id: string, studioId: string): Promise<{ jobId: string }> {
    const record = await this.resolve(id, studioId);
    const condomino = await this.prisma.client.condomino.findUnique({
      where: { id: record.condominoId },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
    if (!condomino?.user.email) {
      throw new BadRequestException('CONDOMINO_EMAIL_MISSING');
    }

    const condominoName = `${condomino.user.firstName} ${condomino.user.lastName}`.trim();

    const jobId = await this.transactionalEmail.send({
      to: condomino.user.email,
      userId: condomino.user.id,
      notificationType: 'delinquency',
      studioId: record.building.studioId,
      subject: `Sollecito pagamento - ${record.building.name}`,
      templateSlug: 'delinquency_reminder',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderDelinquencyReminder({
          condominoName,
          buildingName: record.building.name,
          totalOwed: Number(record.totalOwed),
          monthsOverdue: record.monthsOverdue,
          unpaidRatesCount: record.unpaidRatesCount,
          lastPaymentDate: record.lastPaymentDate?.toLocaleDateString('it-IT'),
          unsubscribeUrl,
          studioInfo,
        }),
    });

    if (jobId) {
      await this.prisma.client.delinquency.update({
        where: { id },
        data: {
          notificationsSent: { increment: 1 },
          lastNotificationDate: new Date(),
        },
      });
    }

    return { jobId: jobId ?? '' };
  }

  async notifyDueForBuilding(buildingId: string, studioId: string): Promise<number> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      select: { delinquencyReminderDays: true },
    });
    const thresholdDays = studio?.delinquencyReminderDays ?? 7;
    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - thresholdDays * MS_PER_DAY);
    const candidates = await this.prisma.client.delinquency.findMany({
      where: {
        buildingId,
        status: { in: ['warning' as DelinquencyStatus, 'critical' as DelinquencyStatus] },
        OR: [{ lastNotificationDate: null }, { lastNotificationDate: { lte: cutoff } }],
      },
      select: { id: true },
    });
    let sent = 0;
    for (const d of candidates) {
      try {
        await this.notify(d.id, studioId);
        sent++;
      } catch {
        // continue with next delinquency
      }
    }
    return sent;
  }

  async syncBuildingDelinquencyTotal(buildingId: string): Promise<void> {
    const aggregate = await this.prisma.client.delinquency.aggregate({
      where: { buildingId },
      _sum: { totalOwed: true },
    });
    const total = Number(aggregate._sum.totalOwed ?? 0);
    await this.prisma.client.building.update({
      where: { id: buildingId },
      data: { delinquencyTotal: total },
    });
  }

  private async upsertOrDeleteDelinquency(condominoId: string, buildingId: string, today: Date): Promise<void> {
    const rates = (await this.prisma.client.rate.findMany({
      where: {
        buildingId,
        unit: {
          unitCondomini: {
            some: {
              condominoId,
              titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] },
            },
          },
        },
      },
      select: { amount: true, paidAmount: true, lateInterestAmount: true, dueDate: true, status: true, paidDate: true },
    })) as unknown as (RateForDelinquency & { paidDate: Date | null })[];

    const aggregate = aggregateCondominoDelinquency(rates, today);

    if (!aggregate) {
      await this.prisma.client.delinquency.deleteMany({ where: { condominoId, buildingId } });
      return;
    }

    const lastPaymentDate = this.findLastPaymentDate(rates);

    await this.prisma.client.delinquency.upsert({
      where: { condominoId_buildingId: { condominoId, buildingId } },
      create: {
        condominoId,
        buildingId,
        totalOwed: aggregate.totalOwed,
        monthsOverdue: aggregate.monthsOverdue,
        status: aggregate.status as DelinquencyStatus,
        unpaidRatesCount: aggregate.unpaidRatesCount,
        lastPaymentDate,
      },
      update: {
        totalOwed: aggregate.totalOwed,
        monthsOverdue: aggregate.monthsOverdue,
        status: aggregate.status as DelinquencyStatus,
        unpaidRatesCount: aggregate.unpaidRatesCount,
        lastPaymentDate,
      },
    });
  }

  private findLastPaymentDate(rates: { paidDate: Date | null }[]): Date | null {
    let latest: Date | null = null;
    for (const r of rates) {
      if (r.paidDate && (!latest || r.paidDate.getTime() > latest.getTime())) {
        latest = r.paidDate;
      }
    }
    return latest;
  }

  private async resolve(id: string, studioId: string): Promise<DelinquencyRecord> {
    const record = await this.prisma.client.delinquency.findUnique({
      where: { id },
      include: DELINQUENCY_INCLUDE,
    });
    if (!record || record.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return record;
  }

  private buildWhere(studioId: string, query: ListDelinquenciesQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { building: { studioId } };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      where.condomino = {
        user: {
          OR: [
            { firstName: { contains: query.search, mode: 'insensitive' } },
            { lastName: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
          ],
        },
      };
    }
    return where;
  }
}
