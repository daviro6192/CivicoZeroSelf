import { Injectable, NotFoundException } from '@nestjs/common';
import { CondominialIncomeQueryDto, CondominialIncomeResponseDto, CondominialIncomeShareDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ACCOUNT_CODES } from '../accounting/chart-of-accounts';
import type { IncomeLetterData } from '../pdf-react/income-letter-pdf';

// Per-condomino exemption threshold for common-parts income (art. 70 TUIR).
export const INCOME_EXEMPTION_THRESHOLD_EUR = 25.82;

export interface IncomeShareRow extends CondominialIncomeShareDto {
  email?: string;
}

export interface IncomeLetterContext {
  building: { id: string; name: string; cf: string | null; studioName: string };
  totalIncome: number;
  rows: IncomeShareRow[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toShareDto(row: IncomeShareRow): CondominialIncomeShareDto {
  return {
    unitId: row.unitId,
    unitNumber: row.unitNumber,
    condominoName: row.condominoName,
    condominoCf: row.condominoCf,
    hasEmail: row.hasEmail,
    millesimi: row.millesimi,
    quota: row.quota,
    taxable: row.taxable,
  };
}

export function toLetterData(context: IncomeLetterContext, row: IncomeShareRow, year: number): IncomeLetterData {
  return {
    year,
    buildingName: context.building.name,
    buildingCf: context.building.cf ?? '',
    condominoName: row.condominoName,
    condominoCf: row.condominoCf ?? '',
    unitNumber: row.unitNumber,
    millesimi: row.millesimi,
    totalIncome: context.totalIncome,
    quota: row.quota,
    taxable: row.taxable,
    threshold: INCOME_EXEMPTION_THRESHOLD_EUR,
  };
}

@Injectable()
export class CondominialIncomeService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(studioId: string, query: CondominialIncomeQueryDto): Promise<CondominialIncomeResponseDto> {
    const context = await this.getLetterContext(studioId, query);
    return {
      buildingId: query.buildingId,
      year: query.year,
      accountCode: ACCOUNT_CODES.redditiPartiComuni,
      totalIncome: context.totalIncome,
      exemptionThreshold: INCOME_EXEMPTION_THRESHOLD_EUR,
      shares: context.rows.map(toShareDto),
    };
  }

  // Total year income from the ledger account plus the millesimal split with
  // the main condomino of each unit; shared by summary, letters and mailing.
  async getLetterContext(studioId: string, query: CondominialIncomeQueryDto): Promise<IncomeLetterContext> {
    const building = await this.resolveBuilding(query.buildingId, studioId);
    const totalIncome = await this.loadYearIncome(query.buildingId, query.year);
    return {
      building,
      totalIncome,
      rows: await this.loadShares(query.buildingId, totalIncome),
    };
  }

  private async loadYearIncome(buildingId: string, year: number): Promise<number> {
    const sums = await this.prisma.client.journalLine.aggregate({
      _sum: { debit: true, credit: true },
      where: {
        account: { buildingId, code: ACCOUNT_CODES.redditiPartiComuni },
        journalEntry: {
          buildingId,
          date: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) },
        },
      },
    });
    return round2(Number(sums._sum.credit ?? 0) - Number(sums._sum.debit ?? 0));
  }

  private async loadShares(buildingId: string, totalIncome: number): Promise<IncomeShareRow[]> {
    const units = await this.prisma.client.unit.findMany({
      where: { buildingId },
      include: {
        unitCondomini: {
          where: { isMain: true },
          include: {
            condomino: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          },
        },
      },
      orderBy: { number: 'asc' },
    });
    const totalMillesimi = units.reduce((sum, unit) => sum + Number(unit.millesimi), 0);
    return units.map((unit) => {
      const condomino = unit.unitCondomini[0]?.condomino;
      const quota = totalMillesimi > 0 ? round2((totalIncome * Number(unit.millesimi)) / totalMillesimi) : 0;
      return {
        unitId: unit.id,
        unitNumber: unit.number,
        condominoName: condomino ? `${condomino.user.firstName} ${condomino.user.lastName}`.trim() : '',
        condominoCf: condomino?.codiceFiscale ?? undefined,
        hasEmail: Boolean(condomino?.user.email),
        email: condomino?.user.email ?? undefined,
        millesimi: Number(unit.millesimi),
        quota,
        taxable: quota > INCOME_EXEMPTION_THRESHOLD_EUR,
      };
    });
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<IncomeLetterContext['building']> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      include: { studio: { select: { name: true } } },
    });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    return { id: building.id, name: building.name, cf: building.cf, studioName: building.studio.name };
  }
}
