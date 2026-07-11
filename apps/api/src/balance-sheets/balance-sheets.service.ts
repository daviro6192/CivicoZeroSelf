import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import {
  CreateBalanceSheetDto,
  UpdateBalanceSheetDto,
  BalanceSheetLineInputDto,
  BalanceSheetResponseDto,
  BalanceSheetType,
  ApplyBalanceProposalDto,
  ExpenseDistributionDto,
  ListBalanceSheetsQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  CreateBalanceSheetFromDocumentDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { mapToResponse, BalanceSheetWithStudio } from './balance-sheets.mappers';
import { notifyBalanceSheetPublished } from './balance-sheets.notifications';
import {
  assertDocumentAvailableForBalanceSheet,
  createBalanceSheetFromDocument,
} from './balance-sheets-from-document.helpers';
import { applyProposalToBalanceSheet, computeExpenseDistribution } from './balance-sheets.helpers';

const INCLUDE_LINES = {
  lines: { include: { supplier: { select: { id: true, company: true } } } },
} as const;

@Injectable()
export class BalanceSheetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async list(
    studioId: string,
    query: ListBalanceSheetsQueryDto,
  ): Promise<PaginatedResponseDto<BalanceSheetResponseDto>> {
    const where = this.buildWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.balanceSheet.findMany({ where, include: INCLUDE_LINES, ...paginateQuery(query) }),
      this.prisma.client.balanceSheet.count({ where }),
    ]);
    const data = items.map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<BalanceSheetResponseDto>;
  }

  async get(id: string, studioId: string): Promise<BalanceSheetResponseDto> {
    const bs = await this.resolve(id, studioId);
    return mapToResponse(bs);
  }

  async create(studioId: string, userId: string, dto: CreateBalanceSheetDto): Promise<BalanceSheetResponseDto> {
    await this.verifyBuildingOwnership(dto.buildingId, studioId);
    await this.checkDuplicate(dto.buildingId, dto.year, dto.type);

    const total = dto.lines.reduce((s: number, l: BalanceSheetLineInputDto) => s + l.amount, 0);
    const bs = await this.prisma.client.balanceSheet.create({
      data: {
        buildingId: dto.buildingId,
        year: dto.year,
        type: dto.type,
        total,
        uploadedBy: userId,
        lines: {
          create: dto.lines.map((l) => ({
            category: l.category,
            amount: l.amount,
            notes: l.notes,
            supplierId: l.supplierId,
          })),
        },
      },
      include: INCLUDE_LINES,
    });
    return mapToResponse(bs);
  }

  async createFromDocument(
    studioId: string,
    userId: string,
    dto: CreateBalanceSheetFromDocumentDto,
  ): Promise<BalanceSheetResponseDto> {
    await this.verifyBuildingOwnership(dto.buildingId, studioId);
    await assertDocumentAvailableForBalanceSheet({
      prisma: this.prisma,
      documentId: dto.documentId,
      buildingId: dto.buildingId,
      studioId,
    });
    await this.checkDuplicate(dto.buildingId, dto.year, dto.type);
    return createBalanceSheetFromDocument({ prisma: this.prisma, studioId, userId, dto });
  }

  async update(id: string, studioId: string, dto: UpdateBalanceSheetDto): Promise<BalanceSheetResponseDto> {
    await this.assertEditable(id, studioId);

    if (dto.lines) {
      const total = dto.lines.reduce((s: number, l: BalanceSheetLineInputDto) => s + l.amount, 0);
      await this.prisma.client.balanceSheetLine.deleteMany({ where: { balanceSheetId: id } });
      const bs = await this.prisma.client.balanceSheet.update({
        where: { id },
        data: {
          total,
          lines: {
            create: dto.lines.map((l) => ({
              category: l.category,
              amount: l.amount,
              notes: l.notes,
            })),
          },
        },
        include: INCLUDE_LINES,
      });
      return mapToResponse(bs);
    }

    const bs = await this.prisma.client.balanceSheet.findUnique({ where: { id }, include: INCLUDE_LINES });
    if (!bs) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return mapToResponse(bs);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.assertEditable(id, studioId);
    await this.prisma.client.balanceSheet.delete({ where: { id } });
  }

  async lock(id: string, studioId: string, userId: string, reason?: string): Promise<BalanceSheetResponseDto> {
    await this.resolve(id, studioId);
    const bs = await this.prisma.client.balanceSheet.update({
      where: { id },
      data: { lockedAt: new Date(), lockedById: userId, lockedReason: reason ?? null },
      include: INCLUDE_LINES,
    });
    await notifyBalanceSheetPublished({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      buildingId: bs.buildingId,
      year: bs.year,
      type: bs.type,
    });
    return mapToResponse(bs);
  }

  async applyProposal(
    studioId: string,
    userId: string,
    dto: ApplyBalanceProposalDto,
  ): Promise<BalanceSheetResponseDto> {
    await this.verifyBuildingOwnership(dto.buildingId, studioId);
    return applyProposalToBalanceSheet(this.prisma, userId, dto);
  }

  async unlock(id: string, studioId: string): Promise<BalanceSheetResponseDto> {
    await this.resolve(id, studioId);
    const bs = await this.prisma.client.balanceSheet.update({
      where: { id },
      data: { lockedAt: null, lockedById: null, lockedReason: null },
      include: INCLUDE_LINES,
    });
    return mapToResponse(bs);
  }

  private async assertEditable(id: string, studioId: string): Promise<void> {
    const bs = await this.resolve(id, studioId);
    if (bs.lockedAt) {
      throw new ConflictException('BALANCE_SHEET_LOCKED');
    }
  }

  async getDistribution(buildingId: string, studioId: string, year: number): Promise<ExpenseDistributionDto[]> {
    await this.verifyBuildingOwnership(buildingId, studioId);
    return computeExpenseDistribution(this.prisma, buildingId, year);
  }

  async listForCondomino(
    user: AuthenticatedUser,
    query: ListBalanceSheetsQueryDto,
  ): Promise<PaginatedResponseDto<BalanceSheetResponseDto>> {
    const condomino = await resolveOwnCondomino(this.prisma, user);
    if (!condomino) {
      return { data: [], meta: buildPaginationMeta(0, query) } as PaginatedResponseDto<BalanceSheetResponseDto>;
    }
    const where = this.buildCondominiWhere(condomino.buildingId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.balanceSheet.findMany({ where, include: INCLUDE_LINES, ...paginateQuery(query) }),
      this.prisma.client.balanceSheet.count({ where }),
    ]);
    const data = items.map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<BalanceSheetResponseDto>;
  }

  async getForCondomino(id: string, user: AuthenticatedUser): Promise<BalanceSheetResponseDto> {
    const condomino = await resolveOwnCondomino(this.prisma, user);
    if (!condomino) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const bs = await this.prisma.client.balanceSheet.findUnique({
      where: { id },
      include: INCLUDE_LINES,
    });
    if (!bs || bs.buildingId !== condomino.buildingId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return mapToResponse(bs);
  }

  private buildCondominiWhere(buildingId: string, query: ListBalanceSheetsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { buildingId };
    if (query.year) {
      where.year = query.year;
    }
    if (query.type) {
      where.type = query.type;
    }
    return where;
  }

  private buildWhere(studioId: string, query: ListBalanceSheetsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { building: { studioId } };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.year) {
      where.year = query.year;
    }
    if (query.type) {
      where.type = query.type;
    }
    return where;
  }

  private async resolve(id: string, studioId: string): Promise<BalanceSheetWithStudio> {
    const bs = await this.prisma.client.balanceSheet.findUnique({
      where: { id },
      include: { ...INCLUDE_LINES, building: { select: { studioId: true } } },
    });
    if (!bs || bs.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return bs;
  }

  private async verifyBuildingOwnership(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async checkDuplicate(buildingId: string, year: number, type: BalanceSheetType): Promise<void> {
    const existing = await this.prisma.client.balanceSheet.findUnique({
      where: { buildingId_year_type: { buildingId, year, type } },
    });
    if (existing) {
      throw new ConflictException('DUPLICATE_ENTRY');
    }
  }
}
