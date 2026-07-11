import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import {
  GenerateRatesDto,
  PayRateDto,
  ListRatesQueryDto,
  RateResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  NON_TENANT_TITOLI,
} from '@civicozero/shared';
import { Quarter, RateStatus, Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { DelinquenciesService } from '../delinquencies/delinquencies.service';
import { mapToResponse, RateWithStudio } from './rates.mappers';
import { notifyRatesGenerated, notifyRatePaid } from './rates.notifications';
import { postRatePaymentEntry, postRatesEmissionEntry, postLateInterestEntry } from './rates.payment.helpers';
import { JournalService } from '../accounting/journal.service';

const RATE_INCLUDE = {
  unit: {
    include: {
      unitCondomini: {
        include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
      },
    },
  },
} as const;

const LEGAL_INTEREST_RATE = 2.5;

const QUARTER_DUE_OFFSETS: Record<string, { month: number; day: number }> = {
  Q1: { month: 2, day: 31 },
  Q2: { month: 5, day: 30 },
  Q3: { month: 8, day: 30 },
  Q4: { month: 11, day: 31 },
};

@Injectable()
export class RatesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => DelinquenciesService))
    private readonly delinquenciesService: DelinquenciesService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly journal: JournalService,
  ) {}

  async list(studioId: string, query: ListRatesQueryDto): Promise<PaginatedResponseDto<RateResponseDto>> {
    const where = this.buildWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.rate.findMany({
        where,
        include: RATE_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ year: 'desc' }, { quarter: 'desc' }],
      }),
      this.prisma.client.rate.count({ where }),
    ]);
    const data = items.map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<RateResponseDto>;
  }

  async get(id: string, studioId: string): Promise<RateResponseDto> {
    const rate = await this.resolve(id, studioId);
    return mapToResponse(rate);
  }

  async generate(studioId: string, buildingId: string, dto: GenerateRatesDto): Promise<RateResponseDto[]> {
    const building = await this.verifyBuilding(buildingId, studioId);
    const quarterTotal = await this.getQuarterTotal(buildingId, dto.year);
    const { unitMillesimi, totalMillesimi } = await this.getMillesimiMap(buildingId);
    const dueDate = this.computeDueDate(building.fiscalYearStartMonth, dto.year, dto.quarter);

    const created: RateResponseDto[] = [];
    for (const [unitId, millesimi] of unitMillesimi) {
      const amount = Math.round(((quarterTotal * millesimi) / totalMillesimi) * 100) / 100;
      const rate = await this.createRateIfNotExists({
        unitId,
        buildingId,
        year: dto.year,
        quarter: dto.quarter,
        amount,
        dueDate,
      });
      if (rate) {
        created.push(rate);
      }
    }

    if (created.length === 0) {
      throw new ConflictException('RATES_ALREADY_EXIST');
    }
    const totalAmount = created.reduce((sum, rate) => sum + rate.amount, 0);
    await postRatesEmissionEntry(this.prisma, this.journal, {
      buildingId,
      year: dto.year,
      quarter: dto.quarter,
      dueDate,
      amount: totalAmount,
    });
    await this.delinquenciesService.recomputeForBuilding(buildingId);
    await notifyRatesGenerated(this.prisma, this.transactionalEmail, buildingId, created);
    return created;
  }

  private async verifyBuilding(buildingId: string, studioId: string): Promise<{ fiscalYearStartMonth: number }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  private async getQuarterTotal(buildingId: string, year: number): Promise<number> {
    const preventivo = await this.prisma.client.balanceSheet.findUnique({
      where: { buildingId_year_type: { buildingId, year, type: 'preventivo' } },
    });
    const consuntivo = await this.prisma.client.balanceSheet.findUnique({
      where: { buildingId_year_type: { buildingId, year, type: 'consuntivo' } },
    });
    const total = Number((preventivo ?? consuntivo)?.total ?? 0);
    if (total === 0) {
      throw new BadRequestException('NO_BALANCE_SHEET');
    }
    return total / 4;
  }

  private async getMillesimiMap(
    buildingId: string,
  ): Promise<{ unitMillesimi: Map<string, number>; totalMillesimi: number }> {
    const units = await this.prisma.client.unit.findMany({
      where: { buildingId },
      select: { id: true, millesimi: true },
    });
    const unitMillesimi = new Map<string, number>();
    let totalMillesimi = 0;
    for (const unit of units) {
      const m = Number(unit.millesimi);
      unitMillesimi.set(unit.id, m);
      totalMillesimi += m;
    }
    if (totalMillesimi === 0) {
      throw new BadRequestException('NO_MILLESIMI');
    }
    return { unitMillesimi, totalMillesimi };
  }

  private computeDueDate(fiscalStart: number, year: number, quarter: string): Date {
    const defaultOffset = { month: 2, day: 31 };
    const offset = QUARTER_DUE_OFFSETS[quarter] ?? defaultOffset;
    const dueMonth = (offset.month + fiscalStart - 1) % 12;
    const dueYear = dueMonth < fiscalStart ? year + 1 : year;
    return new Date(dueYear, dueMonth, offset.day);
  }

  private async createRateIfNotExists(params: {
    unitId: string;
    buildingId: string;
    year: number;
    quarter: string;
    amount: number;
    dueDate: Date;
  }): Promise<RateResponseDto | null> {
    const existing = await this.prisma.client.rate.findUnique({
      where: {
        unitId_year_quarter: {
          unitId: params.unitId,
          year: params.year,
          quarter: params.quarter as Quarter,
        },
      },
    });
    if (existing) {
      return null;
    }
    const rate = await this.prisma.client.rate.create({
      data: {
        unitId: params.unitId,
        buildingId: params.buildingId,
        year: params.year,
        quarter: params.quarter as Quarter,
        amount: params.amount,
        dueDate: params.dueDate,
      },
      include: RATE_INCLUDE,
    });
    return mapToResponse(rate);
  }

  async pay(id: string, studioId: string, dto: PayRateDto): Promise<RateResponseDto> {
    const rate = await this.resolve(id, studioId);
    const currentPaid = Number(rate.paidAmount);
    const totalDue = Number(rate.amount) + Number(rate.lateInterestAmount);
    const newPaid = currentPaid + dto.amount;

    if (newPaid > totalDue) {
      throw new BadRequestException('OVERPAYMENT');
    }

    // A rate is considered paid once its principal quota is covered. Accrued late
    // interest is tracked separately and must not keep the quota "da incassare",
    // otherwise recording the payment leaves the rate stuck as partially_paid.
    const status = newPaid >= Number(rate.amount) ? 'paid' : 'partially_paid';
    const paidDate = dto.paidDate ? new Date(dto.paidDate) : new Date();

    const updated = await this.prisma.client.rate.update({
      where: { id },
      data: {
        paidAmount: newPaid,
        status: status as RateStatus,
        paidDate: status === 'paid' ? paidDate : rate.paidDate,
      },
      include: RATE_INCLUDE,
    });
    const nonTenantCondominoIds = updated.unit.unitCondomini
      .filter((uc) => (NON_TENANT_TITOLI as unknown as string[]).includes(uc.titolo as unknown as string))
      .map((uc) => uc.condominoId);
    await postRatePaymentEntry(this.prisma, this.journal, {
      rate: updated,
      amount: dto.amount,
      paidDate,
    });
    for (const condominoId of nonTenantCondominoIds) {
      await this.delinquenciesService.recomputeForCondomino(condominoId, rate.buildingId);
    }
    if (status === 'paid') {
      await notifyRatePaid({
        prisma: this.prisma,
        transactionalEmail: this.transactionalEmail,
        unitId: rate.unitId,
        buildingId: rate.buildingId,
        amount: dto.amount,
        paidDate,
      });
    }
    return mapToResponse(updated);
  }

  async calculateLateInterest(buildingId: string, studioId: string): Promise<number> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const annualRate = building.lateInterestRate ? Number(building.lateInterestRate) : LEGAL_INTEREST_RATE;
    const dailyRate = annualRate / 365 / 100;
    const today = new Date();

    const unpaidRates = await this.prisma.client.rate.findMany({
      where: { buildingId, status: { in: ['unpaid', 'partially_paid', 'due_soon'] }, dueDate: { lt: today } },
    });

    let totalUpdated = 0;
    let interestDelta = 0;
    for (const rate of unpaidRates) {
      const unpaid = Number(rate.amount) - Number(rate.paidAmount);
      const daysLate = Math.floor((today.getTime() - rate.dueDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysLate <= 0 || unpaid <= 0) {
        continue;
      }
      const interest = Math.round(unpaid * dailyRate * daysLate * 100) / 100;
      await this.prisma.client.rate.update({
        where: { id: rate.id },
        data: { lateInterestAmount: interest },
      });
      interestDelta += interest - Number(rate.lateInterestAmount);
      totalUpdated++;
    }
    await postLateInterestEntry(this.prisma, this.journal, {
      buildingId,
      amount: Math.round(interestDelta * 100) / 100,
      date: today,
    });
    return totalUpdated;
  }

  private buildWhere(studioId: string, query: ListRatesQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { building: { studioId } };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.year) {
      where.year = query.year;
    }
    if (query.quarter) {
      where.quarter = query.quarter;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.unitId) {
      where.unitId = query.unitId;
    }
    if (query.condominoId) {
      where.unit = {
        unitCondomini: {
          some: {
            condominoId: query.condominoId,
            titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] },
          },
        },
      };
    }
    return where;
  }

  private async resolve(id: string, studioId: string): Promise<RateWithStudio> {
    const rate = await this.prisma.client.rate.findUnique({
      where: { id },
      include: { ...RATE_INCLUDE, building: { select: { studioId: true } } },
    });
    if (!rate || rate.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return rate;
  }
}
