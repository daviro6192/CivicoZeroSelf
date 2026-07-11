import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import {
  CreateBuildingWorkDto,
  UpdateBuildingWorkDto,
  ListBuildingWorksQueryDto,
  BuildingWorkResponseDto,
  AddWorkPaymentDto,
  WorkDeductionsResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { computeDeductionRows, buildDeductionsTxt, DeductionUnit } from './building-works.deductions';

const ALIQUOTE = [36, 50];
const DELINQUENT_STATUSES = new Set(['delinquent', 'critical']);

interface WorkWithPayments {
  id: string;
  buildingId: string;
  description: string;
  aliquota: number;
  fiscalYear: number;
  amountPaid: unknown;
  createdAt: Date;
  payments: { amount: unknown }[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function mapWork(work: WorkWithPayments): BuildingWorkResponseDto {
  return {
    id: work.id,
    buildingId: work.buildingId,
    description: work.description,
    aliquota: work.aliquota,
    fiscalYear: work.fiscalYear,
    amountPaid: Number(work.amountPaid),
    paymentsTotal: round2(work.payments.reduce((sum, payment) => sum + Number(payment.amount), 0)),
    createdAt: work.createdAt.toISOString(),
  };
}

@Injectable()
export class BuildingWorksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(studioId: string, query: ListBuildingWorksQueryDto): Promise<BuildingWorkResponseDto[]> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const works = await this.prisma.client.buildingWork.findMany({
      where: { buildingId: query.buildingId, ...(query.fiscalYear !== undefined && { fiscalYear: query.fiscalYear }) },
      include: { payments: { select: { amount: true } } },
      orderBy: [{ fiscalYear: 'desc' }, { createdAt: 'desc' }],
    });
    return works.map(mapWork);
  }

  async create(studioId: string, dto: CreateBuildingWorkDto): Promise<BuildingWorkResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    this.assertAliquota(dto.aliquota);
    const created = await this.prisma.client.buildingWork.create({
      data: {
        buildingId: dto.buildingId,
        description: dto.description.trim(),
        aliquota: dto.aliquota,
        fiscalYear: dto.fiscalYear,
        amountPaid: dto.amountPaid,
      },
      include: { payments: { select: { amount: true } } },
    });
    return mapWork(created);
  }

  async update(id: string, studioId: string, dto: UpdateBuildingWorkDto): Promise<BuildingWorkResponseDto> {
    await this.resolve(id, studioId);
    if (dto.aliquota !== undefined) {
      this.assertAliquota(dto.aliquota);
    }
    const updated = await this.prisma.client.buildingWork.update({
      where: { id },
      data: {
        ...(dto.description !== undefined && { description: dto.description.trim() }),
        ...(dto.aliquota !== undefined && { aliquota: dto.aliquota }),
        ...(dto.amountPaid !== undefined && { amountPaid: dto.amountPaid }),
      },
      include: { payments: { select: { amount: true } } },
    });
    return mapWork(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolve(id, studioId);
    await this.prisma.client.buildingWork.delete({ where: { id } });
  }

  async addPayment(workId: string, studioId: string, dto: AddWorkPaymentDto): Promise<void> {
    const work = await this.resolve(workId, studioId);
    const unit = await this.prisma.client.unit.findUnique({ where: { id: dto.unitId } });
    if (!unit || unit.buildingId !== work.buildingId) {
      throw new NotFoundException('UNIT_NOT_FOUND');
    }
    await this.prisma.client.buildingWorkPayment.create({
      data: { workId, unitId: dto.unitId, amount: dto.amount, paidDate: new Date(dto.paidDate) },
    });
  }

  async deletePayment(workId: string, paymentId: string, studioId: string): Promise<void> {
    await this.resolve(workId, studioId);
    const payment = await this.prisma.client.buildingWorkPayment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.workId !== workId) {
      throw new NotFoundException('PAYMENT_NOT_FOUND');
    }
    await this.prisma.client.buildingWorkPayment.delete({ where: { id: paymentId } });
  }

  async getDeductions(workId: string, studioId: string): Promise<WorkDeductionsResponseDto> {
    const work = await this.resolve(workId, studioId);
    const units = await this.loadDeductionUnits(work.buildingId, workId, work.fiscalYear);
    const rows = computeDeductionRows({ amountPaid: Number(work.amountPaid), aliquota: work.aliquota }, units);
    return {
      workId,
      description: work.description,
      aliquota: work.aliquota,
      fiscalYear: work.fiscalYear,
      amountPaid: Number(work.amountPaid),
      rows,
      totalDetrazioni: round2(rows.reduce((sum, row) => sum + row.detrazione, 0)),
    };
  }

  async getExport(workId: string, studioId: string): Promise<{ content: string; fileName: string }> {
    const work = await this.resolve(workId, studioId);
    const building = await this.prisma.client.building.findUniqueOrThrow({
      where: { id: work.buildingId },
      select: { name: true, cf: true },
    });
    const deductions = await this.getDeductions(workId, studioId);
    return {
      content: buildDeductionsTxt({ name: building.name, cf: building.cf ?? '' }, deductions),
      fileName: `detrazioni-${String(work.fiscalYear)}.txt`,
    };
  }

  // Units with main condomino, delinquency flag and payments within 31/12.
  private async loadDeductionUnits(buildingId: string, workId: string, fiscalYear: number): Promise<DeductionUnit[]> {
    const units = await this.prisma.client.unit.findMany({
      where: { buildingId },
      include: {
        unitCondomini: {
          where: { isMain: true },
          include: {
            condomino: {
              include: {
                user: { select: { firstName: true, lastName: true } },
                delinquencies: { where: { buildingId } },
              },
            },
          },
        },
        workPayments: { where: { workId, paidDate: { lt: new Date(Date.UTC(fiscalYear + 1, 0, 1)) } } },
      },
      orderBy: { number: 'asc' },
    });
    return units.map((unit) => {
      const condomino = unit.unitCondomini[0]?.condomino;
      return {
        id: unit.id,
        number: unit.number,
        millesimi: Number(unit.millesimi),
        condominoName: condomino ? `${condomino.user.firstName} ${condomino.user.lastName}`.trim() : '',
        condominoCf: condomino?.codiceFiscale ?? undefined,
        moroso: (condomino?.delinquencies ?? []).some((row) => DELINQUENT_STATUSES.has(row.status)),
        versato: round2(unit.workPayments.reduce((sum, payment) => sum + Number(payment.amount), 0)),
      };
    });
  }

  private assertAliquota(aliquota: number): void {
    if (!ALIQUOTE.includes(aliquota)) {
      throw new BadRequestException('INVALID_ALIQUOTA');
    }
  }

  private async resolve(
    id: string,
    studioId: string,
  ): Promise<{
    id: string;
    buildingId: string;
    description: string;
    aliquota: number;
    fiscalYear: number;
    amountPaid: unknown;
  }> {
    const work = await this.prisma.client.buildingWork.findUnique({
      where: { id },
      include: { building: { select: { studioId: true } } },
    });
    if (!work || work.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return work;
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }
}
