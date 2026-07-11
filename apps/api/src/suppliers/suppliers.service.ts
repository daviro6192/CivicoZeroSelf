import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CreateSupplierDto,
  UpdateSupplierDto,
  ListSuppliersQueryDto,
  SupplierResponseDto,
  SupplierCreateResultDto,
  SupplierPublicDto,
  SupplierPaymentDto,
  MaintenanceResponseDto,
  TransactionResponseDto,
  PaginatedResponseDto,
  PaginatedQueryDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { SupplierRecord, mapToResponse, mapToPublic, mapMaintenance, mapTransaction } from './suppliers.mappers';
import { createSupplierWithInvite, createLinkRequest } from './suppliers.create.helpers';
import { assertValidRitenutaType } from './suppliers.helpers';

const MAINTENANCE_INCLUDE = {
  building: { select: { id: true, name: true } },
  supplier: { select: { id: true, company: true } },
} as const;

const TRANSACTION_INCLUDE = {
  building: { select: { id: true, name: true } },
  supplier: { select: { id: true, company: true } },
} as const;

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async list(studioId: string, query: ListSuppliersQueryDto): Promise<PaginatedResponseDto<SupplierResponseDto>> {
    const where = this.buildListWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.supplier.findMany({ where, ...paginateQuery(query) }),
      this.prisma.client.supplier.count({ where }),
    ]);
    const completedJobsBySupplier = await this.completedJobsBySupplier(items.map((s) => s.id));
    const data = items.map((s) => mapToResponse(s, completedJobsBySupplier.get(s.id) ?? 0));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<SupplierResponseDto>;
  }

  private async completedJobsBySupplier(supplierIds: string[]): Promise<Map<string, number>> {
    if (supplierIds.length === 0) {
      return new Map();
    }
    const grouped = await this.prisma.client.maintenance.groupBy({
      by: ['supplierId'],
      where: { supplierId: { in: supplierIds }, status: 'completato' },
      _count: { _all: true },
    });
    const result = new Map<string, number>();
    for (const row of grouped) {
      if (row.supplierId) {
        result.set(row.supplierId, row._count._all);
      }
    }
    return result;
  }

  async listForCondomino(
    studioId: string,
    query: ListSuppliersQueryDto,
  ): Promise<PaginatedResponseDto<SupplierPublicDto>> {
    const where = this.buildListWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.supplier.findMany({ where, ...paginateQuery(query) }),
      this.prisma.client.supplier.count({ where }),
    ]);
    const data = items.map((s) => mapToPublic(s));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<SupplierPublicDto>;
  }

  async getByUserId(userId: string, studioId?: string): Promise<SupplierResponseDto> {
    const supplier = await this.resolveSupplierByUserId(userId, studioId);
    const completed = await this.countCompletedJobs(supplier.id);
    return mapToResponse(supplier, completed);
  }

  private async countCompletedJobs(supplierId: string): Promise<number> {
    return this.prisma.client.maintenance.count({
      where: { supplierId, status: 'completato' },
    });
  }

  async updateByUserId(
    userId: string,
    studioId: string | undefined,
    dto: UpdateSupplierDto,
  ): Promise<SupplierResponseDto> {
    const supplier = await this.resolveSupplierByUserId(userId, studioId);
    const fields: Record<string, unknown> = {};
    const keys = ['company', 'phone', 'email', 'address', 'category'] as const;
    for (const key of keys) {
      if (dto[key] !== undefined) {
        fields[key] = dto[key];
      }
    }
    const updated = await this.prisma.client.supplier.update({
      where: { id: supplier.id },
      data: fields,
    });
    const completed = await this.countCompletedJobs(updated.id);
    return mapToResponse(updated, completed);
  }

  async get(id: string, studioId: string): Promise<SupplierResponseDto> {
    const supplier = await this.resolveSupplier(id, studioId);
    const completed = await this.countCompletedJobs(supplier.id);
    return mapToResponse(supplier, completed);
  }

  async getForCondomino(id: string, studioId: string): Promise<SupplierPublicDto> {
    const supplier = await this.resolveSupplier(id, studioId);
    return mapToPublic(supplier);
  }

  async create(studioId: string, dto: CreateSupplierDto): Promise<SupplierCreateResultDto> {
    const suppliersCount = await this.prisma.client.supplier.count({
      where: { studioId, isActive: true },
    });
    await this.planFeatures.assertLimit(studioId, 'maxSuppliers', suppliersCount);
    const ctx = { prisma: this.prisma, emailQueue: this.emailQueue, studioId, dto };
    const existingUser = await this.prisma.client.user.findUnique({ where: { email: dto.email } });
    if (existingUser) {
      return createLinkRequest(ctx, existingUser);
    }
    return createSupplierWithInvite(ctx);
  }

  async update(id: string, studioId: string, dto: UpdateSupplierDto): Promise<SupplierResponseDto> {
    await this.resolveSupplier(id, studioId);
    assertValidRitenutaType(dto.ritenutaType);
    const fields: Record<string, unknown> = {};
    const keys = [
      'company',
      'contact',
      'email',
      'phone',
      'piva',
      'iban',
      'address',
      'category',
      'codiceFiscale',
      'regimeFiscale',
      'ritenutaType',
      'codiceDestinatario',
      'pec',
      'defaultExpenseAccountCode',
    ] as const;
    for (const key of keys) {
      if (dto[key] !== undefined) {
        fields[key] = dto[key];
      }
    }
    if (dto.jobsCompleted !== undefined) {
      fields.jobsCompleted = dto.jobsCompleted;
    }
    if (dto.buildingIds !== undefined) {
      fields.buildings = { set: dto.buildingIds.map((bid) => ({ id: bid })) };
    }
    const updated = await this.prisma.client.supplier.update({ where: { id }, data: fields });
    const completed = await this.countCompletedJobs(updated.id);
    return mapToResponse(updated, completed);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolveSupplier(id, studioId);
    await this.prisma.client.supplier.update({ where: { id }, data: { isActive: false } });
  }

  async linkBuilding(supplierId: string, buildingId: string, studioId: string): Promise<SupplierResponseDto> {
    await this.resolveSupplier(supplierId, studioId);
    await this.assertBuildingInStudio(buildingId, studioId);
    const updated = await this.prisma.client.supplier.update({
      where: { id: supplierId },
      data: { buildings: { connect: { id: buildingId } } },
      include: { buildings: { select: { id: true, name: true } } },
    });
    const completed = await this.countCompletedJobs(updated.id);
    return mapToResponse(updated, completed);
  }

  async unlinkBuilding(supplierId: string, buildingId: string, studioId: string): Promise<SupplierResponseDto> {
    await this.resolveSupplier(supplierId, studioId);
    const updated = await this.prisma.client.supplier.update({
      where: { id: supplierId },
      data: { buildings: { disconnect: { id: buildingId } } },
      include: { buildings: { select: { id: true, name: true } } },
    });
    const completed = await this.countCompletedJobs(updated.id);
    return mapToResponse(updated, completed);
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findFirst({
      where: { id: buildingId, studioId, isActive: true },
      select: { id: true },
    });
    if (!building) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  async getMaintenances(
    supplierId: string,
    studioId: string,
    query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<MaintenanceResponseDto>> {
    await this.resolveSupplier(supplierId, studioId);
    const where = { supplierId };
    const [items, total] = await Promise.all([
      this.prisma.client.maintenance.findMany({ where, include: MAINTENANCE_INCLUDE, ...paginateQuery(query) }),
      this.prisma.client.maintenance.count({ where }),
    ]);
    const data = items.map(mapMaintenance);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<MaintenanceResponseDto>;
  }

  async getMyPayments(userId: string, studioId?: string): Promise<SupplierPaymentDto[]> {
    const supplier = await this.resolveSupplierByUserId(userId, studioId);
    const transactions = await this.prisma.client.transaction.findMany({
      where: { supplierId: supplier.id, isActive: true },
      include: { building: { select: { name: true } } },
      orderBy: { date: 'desc' },
    });
    return transactions.map((t) => {
      const dto = new SupplierPaymentDto();
      dto.id = t.id;
      dto.date = t.date.toISOString();
      dto.amount = Number(t.amount);
      dto.description = t.description;
      dto.buildingName = t.building.name;
      return dto;
    });
  }

  async getTransactions(
    supplierId: string,
    studioId: string,
    query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<TransactionResponseDto>> {
    await this.resolveSupplier(supplierId, studioId);
    const where = { supplierId };
    const [items, total] = await Promise.all([
      this.prisma.client.transaction.findMany({ where, include: TRANSACTION_INCLUDE, ...paginateQuery(query) }),
      this.prisma.client.transaction.count({ where }),
    ]);
    const data = items.map(mapTransaction);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<TransactionResponseDto>;
  }

  private async resolveSupplierByUserId(userId: string, studioId?: string): Promise<SupplierRecord> {
    const supplier = await this.prisma.client.supplier.findFirst({
      where: { userId, isActive: true, ...(studioId ? { studioId } : {}) },
      include: { buildings: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });
    if (!supplier) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return supplier;
  }

  private async resolveSupplier(id: string, studioId: string): Promise<SupplierRecord> {
    const supplier = await this.prisma.client.supplier.findUnique({
      where: { id },
      include: { buildings: { select: { id: true, name: true } } },
    });
    if (!supplier || supplier.studioId !== studioId || !supplier.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return supplier;
  }

  private buildListWhere(studioId: string, query: ListSuppliersQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { isActive: true, studioId };
    if (query.search) {
      where.company = { contains: query.search, mode: 'insensitive' };
    }
    if (query.category) {
      where.category = query.category;
    }
    if (query.buildingId) {
      where.OR = [
        { buildings: { some: { id: query.buildingId } } },
        { maintenances: { some: { buildingId: query.buildingId } } },
      ];
    }
    return where;
  }
}
