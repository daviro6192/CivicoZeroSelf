import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  GenerateAnnualReportDto,
  UpdateAnnualReportDto,
  ApproveAnnualReportDto,
  ListAnnualReportsQueryDto,
  AnnualReportResponseDto,
  ExpenseDistributionDto,
  ExpenseCategoryBreakdownDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { mapToResponse, mapToPdfExport, AnnualReportWithStudio, PdfExportData } from './annual-reports.mappers';
import { notifyAnnualReportApproved } from './annual-reports.notifications';
import { buildBudgetComparison, collectMillesimiByCondomino, collectPaidByCondomino } from './annual-reports.helpers';

const REPORT_INCLUDE = { expenseCategories: true } as const;

@Injectable()
export class AnnualReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async list(
    studioId: string,
    query: ListAnnualReportsQueryDto,
  ): Promise<PaginatedResponseDto<AnnualReportResponseDto>> {
    const where = this.buildWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.annualReport.findMany({
        where,
        include: REPORT_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.client.annualReport.count({ where }),
    ]);
    const data = items.map((r) => mapToResponse(r));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<AnnualReportResponseDto>;
  }

  async get(id: string, studioId: string): Promise<AnnualReportResponseDto> {
    const report = await this.resolve(id, studioId);
    const comparison = await buildBudgetComparison(this.prisma, report);
    return mapToResponse(report, comparison);
  }

  async generate(studioId: string, dto: GenerateAnnualReportDto): Promise<AnnualReportResponseDto> {
    await this.verifyBuildingOwnership(dto.buildingId, studioId);

    const existing = await this.prisma.client.annualReport.findUnique({
      where: { buildingId_year: { buildingId: dto.buildingId, year: dto.year } },
    });
    if (existing) {
      throw new ConflictException('REPORT_ALREADY_EXISTS');
    }

    const yearStart = new Date(Date.UTC(dto.year, 0, 1));
    const yearEnd = new Date(Date.UTC(dto.year, 11, 31, 23, 59, 59));
    const transactions = await this.prisma.client.transaction.findMany({
      where: {
        buildingId: dto.buildingId,
        isActive: true,
        date: { gte: yearStart, lte: yearEnd },
      },
      select: { type: true, amount: true, category: true },
    });

    if (transactions.length === 0) {
      throw new BadRequestException('NO_TRANSACTIONS_IN_YEAR');
    }

    let totalIncome = 0;
    let totalExpenses = 0;
    const expByCat = new Map<string, number>();
    for (const tx of transactions) {
      const amount = Number(tx.amount);
      if (tx.type === 'entrata') {
        totalIncome += amount;
      } else {
        totalExpenses += amount;
        expByCat.set(tx.category, (expByCat.get(tx.category) ?? 0) + amount);
      }
    }

    const balance = Math.round((totalIncome - totalExpenses) * 100) / 100;
    const created = await this.prisma.client.annualReport.create({
      data: {
        buildingId: dto.buildingId,
        year: dto.year,
        status: 'draft',
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        balance,
        expenseCategories: {
          create: Array.from(expByCat.entries()).map(([category, amount]) => ({
            category,
            amount: Math.round(amount * 100) / 100,
          })),
        },
      },
      include: REPORT_INCLUDE,
    });
    return mapToResponse(created);
  }

  async update(id: string, studioId: string, dto: UpdateAnnualReportDto): Promise<AnnualReportResponseDto> {
    const existing = await this.resolve(id, studioId);
    if (existing.status !== 'draft') {
      throw new ConflictException('NOT_DRAFT');
    }
    const data: Record<string, unknown> = {};
    if (dto.explanatoryNotes !== undefined) {
      data.explanatoryNotes = dto.explanatoryNotes;
    }
    if (dto.expenseCategories) {
      const totalExpenses = dto.expenseCategories.reduce((s, c) => s + c.amount, 0);
      data.totalExpenses = Math.round(totalExpenses * 100) / 100;
      data.balance = Math.round((Number(existing.totalIncome) - totalExpenses) * 100) / 100;
      await this.prisma.client.annualReportExpenseCategory.deleteMany({ where: { annualReportId: id } });
    }

    const updated = await this.prisma.client.annualReport.update({
      where: { id },
      data: {
        ...data,
        ...(dto.expenseCategories && {
          expenseCategories: {
            create: dto.expenseCategories.map((c) => ({
              category: c.category,
              amount: Math.round(c.amount * 100) / 100,
            })),
          },
        }),
      },
      include: REPORT_INCLUDE,
    });
    return mapToResponse(updated);
  }

  async approve(id: string, studioId: string, dto: ApproveAnnualReportDto): Promise<AnnualReportResponseDto> {
    const existing = await this.resolve(id, studioId);
    if (existing.status !== 'draft') {
      throw new ConflictException('NOT_DRAFT');
    }
    const assembly = await this.prisma.client.assembly.findUnique({ where: { id: dto.assemblyId } });
    if (!assembly || assembly.buildingId !== existing.buildingId) {
      throw new NotFoundException('ASSEMBLY_NOT_FOUND');
    }

    const [updated] = await this.prisma.client.$transaction([
      this.prisma.client.annualReport.update({
        where: { id },
        data: { status: 'approved', assemblyId: dto.assemblyId },
        include: REPORT_INCLUDE,
      }),
      this.prisma.client.assembly.update({
        where: { id: dto.assemblyId },
        data: { annualReportId: id },
      }),
    ]);
    await notifyAnnualReportApproved({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      buildingId: existing.buildingId,
      year: existing.year,
    });
    return mapToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const existing = await this.resolve(id, studioId);
    if (existing.status !== 'draft') {
      throw new ConflictException('NOT_DRAFT');
    }
    await this.prisma.client.annualReport.delete({ where: { id } });
  }

  async getDistribution(id: string, studioId: string): Promise<ExpenseDistributionDto[]> {
    const report = await this.resolve(id, studioId);
    const totalExpenses = Number(report.totalExpenses);
    if (totalExpenses === 0) {
      return [];
    }

    const cMap = await collectMillesimiByCondomino(this.prisma, report.buildingId);
    const totalMillesimi = Array.from(cMap.values()).reduce((s, v) => s + v.millesimi, 0);
    if (totalMillesimi === 0) {
      return [];
    }
    const paid = await collectPaidByCondomino(this.prisma, report.buildingId, report.year);
    const cats = report.expenseCategories.map((c) => ({ category: c.category, amount: Number(c.amount) }));

    return Array.from(cMap.entries()).map(([cId, { name, millesimi }]) => {
      const share = millesimi / totalMillesimi;
      const totalDue = Math.round(totalExpenses * share * 100) / 100;
      const totalPaid = paid.get(cId) ?? 0;
      const dto = new ExpenseDistributionDto();
      Object.assign(dto, { condominoId: cId, condominoName: name, millesimi, totalDue, totalPaid });
      dto.totalUnpaid = Math.round((totalDue - totalPaid) * 100) / 100;
      dto.categories = cats.map((c) => {
        const cat = new ExpenseCategoryBreakdownDto();
        Object.assign(cat, { category: c.category, amount: Math.round(c.amount * share * 100) / 100 });
        return cat;
      });
      return dto;
    });
  }

  async getForPdf(id: string, studioId: string): Promise<PdfExportData> {
    const raw = await this.prisma.client.annualReport.findUnique({
      where: { id },
      include: {
        expenseCategories: true,
        building: {
          select: { name: true, address: true, city: true, cap: true, studioId: true },
        },
      },
    });
    if (!raw || raw.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const comparison = await buildBudgetComparison(this.prisma, raw);
    return mapToPdfExport(raw, comparison);
  }

  private buildWhere(studioId: string, q: ListAnnualReportsQueryDto): Record<string, unknown> {
    const w: Record<string, unknown> = { building: { studioId } };
    if (q.buildingId) {
      w.buildingId = q.buildingId;
    }
    if (q.year) {
      w.year = q.year;
    }
    if (q.status) {
      w.status = q.status;
    }
    return w;
  }

  private async resolve(id: string, studioId: string): Promise<AnnualReportWithStudio> {
    const report = await this.prisma.client.annualReport.findUnique({
      where: { id },
      include: { ...REPORT_INCLUDE, building: { select: { studioId: true } } },
    });
    if (!report || report.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return report;
  }

  private async verifyBuildingOwnership(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }
}
