import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import {
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  MaintenanceResponseDto,
  ListMaintenancesQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  BulkCreateMaintenanceDto,
  BulkCreateMaintenanceResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { AuthenticatedUser } from '../auth/types';
import {
  notifyMaintenanceAssigned,
  notifyMaintenanceCompleted,
  notifyCondominiMaintenanceScheduled,
  notifyCondominiMaintenanceStarted,
  notifyCondominiMaintenanceCompleted,
} from './maintenances.notifications';
import {
  MaintenanceRecord,
  MAINT_INCLUDE,
  VALID_TRANSITIONS,
  mapToResponse,
  buildUpdateData,
} from './maintenances.helpers';
import { prefetchBulkContext, validateBulkMaintenance, executeBulkMaintenance } from './maintenances-bulk.helpers';
import { applyMaintenanceScopeFilter, getCondominoBuildingIds } from './maintenances.scope.helpers';

@Injectable()
export class MaintenancesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async list(
    user: AuthenticatedUser,
    query: ListMaintenancesQueryDto,
  ): Promise<PaginatedResponseDto<MaintenanceResponseDto>> {
    const where = await this.buildListWhere(user, query);
    const [items, total] = await Promise.all([
      this.prisma.client.maintenance.findMany({
        where,
        include: MAINT_INCLUDE,
        ...paginateQuery(query),
      }),
      this.prisma.client.maintenance.count({ where }),
    ]);
    const data = (items as unknown as MaintenanceRecord[]).map((m) => mapToResponse(m));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<MaintenanceResponseDto>;
  }

  async get(id: string, user: AuthenticatedUser): Promise<MaintenanceResponseDto> {
    const maintenance = await this.prisma.client.maintenance.findUnique({
      where: { id },
      include: MAINT_INCLUDE,
    });
    if (!maintenance) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertOwnership(maintenance as unknown as MaintenanceRecord, user);
    return mapToResponse(maintenance as unknown as MaintenanceRecord);
  }

  async create(user: AuthenticatedUser, dto: CreateMaintenanceDto): Promise<MaintenanceResponseDto> {
    const studioId = this.requireStudioId(user);
    await this.verifyBuildingOwnership(dto.buildingId, studioId);
    if (dto.supplierId) {
      await this.verifySupplierExists(dto.supplierId, studioId);
    }
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const monthMaintenances = await this.prisma.client.maintenance.count({
      where: { building: { studioId }, createdAt: { gte: monthStart } },
    });
    await this.planFeatures.assertLimit(studioId, 'maxMaintenancesPerMonth', monthMaintenances);
    const maintenance = await this.prisma.client.maintenance.create({
      data: {
        title: dto.title,
        buildingId: dto.buildingId,
        supplierId: dto.supplierId ?? null,
        category: dto.category,
        kind: dto.kind ?? 'intervento',
        priority: dto.priority ?? 'media',
        cost: dto.cost ?? null,
        description: dto.description ?? null,
        notes: dto.notes ?? null,
        scheduledDate: dto.scheduledDate ? new Date(dto.scheduledDate) : null,
      },
      include: MAINT_INCLUDE,
    });
    if (dto.supplierId) {
      await notifyMaintenanceAssigned({
        prisma: this.prisma,
        emailQueue: this.emailQueue,
        maintenanceId: maintenance.id,
        supplierId: dto.supplierId,
        studioId,
        maintenanceTitle: dto.title,
        buildingName: maintenance.building.name,
      });
    }
    return mapToResponse(maintenance as unknown as MaintenanceRecord);
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateMaintenanceDto): Promise<MaintenanceResponseDto> {
    const existing = await this.resolveExisting(id, user);
    this.validateStatusTransition(existing.status, dto.status);
    this.validateCompletionDate(dto);
    if (dto.supplierId) {
      await this.verifySupplierExists(dto.supplierId, this.requireStudioId(user));
    }
    const data = buildUpdateData(dto, existing);
    const updated = await this.prisma.client.maintenance.update({
      where: { id },
      data,
      include: MAINT_INCLUDE,
    });
    const studioId = existing.building?.studioId ?? this.requireStudioId(user);
    await this.maybeNotifyStatusChange(existing.status, updated as unknown as MaintenanceRecord, studioId);
    return mapToResponse(updated as unknown as MaintenanceRecord);
  }

  private async maybeNotifyStatusChange(
    oldStatus: string,
    updated: MaintenanceRecord & { lastNotifiedStatus?: string | null; scheduledDate?: Date | null },
    studioId: string,
  ): Promise<void> {
    if (updated.status === 'completato' && oldStatus !== 'completato') {
      await notifyMaintenanceCompleted({
        prisma: this.prisma,
        emailQueue: this.emailQueue,
        maintenanceId: updated.id,
        buildingId: updated.buildingId,
        maintenanceTitle: updated.title,
        studioId,
      });
    }
    await this.maybeBroadcastCondomini(updated, studioId);
  }

  private async maybeBroadcastCondomini(
    updated: MaintenanceRecord & { lastNotifiedStatus?: string | null; scheduledDate?: Date | null },
    studioId: string,
  ): Promise<void> {
    if (updated.status === updated.lastNotifiedStatus) {
      return;
    }
    const args = {
      prisma: this.prisma,
      emailQueue: this.emailQueue,
      maintenanceId: updated.id,
      buildingId: updated.buildingId,
      maintenanceTitle: updated.title,
      studioId,
      scheduledDate: updated.scheduledDate ?? null,
    };
    let sent = false;
    if (updated.status === 'programmata') {
      await notifyCondominiMaintenanceScheduled(args);
      sent = true;
    } else if (updated.status === 'in_corso') {
      await notifyCondominiMaintenanceStarted(args);
      sent = true;
    } else if (updated.status === 'completato') {
      await notifyCondominiMaintenanceCompleted(args);
      sent = true;
    }
    if (sent) {
      await this.prisma.client.maintenance.update({
        where: { id: updated.id },
        data: { lastNotifiedStatus: updated.status },
      });
    }
  }

  async delete(id: string, user: AuthenticatedUser): Promise<void> {
    await this.resolveExisting(id, user);
    await this.prisma.client.maintenance.delete({ where: { id } });
  }

  async createBulk(user: AuthenticatedUser, dto: BulkCreateMaintenanceDto): Promise<BulkCreateMaintenanceResponseDto> {
    const studioId = this.requireStudioId(user);
    await this.verifyBuildingOwnership(dto.buildingId, studioId);
    const ctx = await prefetchBulkContext(this.prisma, studioId, dto.items);
    const errors = validateBulkMaintenance(dto.items, ctx);
    if (errors.length > 0) {
      return { created: 0, errors };
    }
    const result = await executeBulkMaintenance(this.prisma, dto);
    return { created: result.created, errors: [] };
  }

  private async resolveExisting(
    id: string,
    user: AuthenticatedUser,
  ): Promise<MaintenanceRecord & { completedDate: Date | null; startedAt: Date | null; scheduledDate: Date | null }> {
    const existing = await this.prisma.client.maintenance.findUnique({
      where: { id },
      include: MAINT_INCLUDE,
    });
    if (!existing) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.assertOwnership(existing as unknown as MaintenanceRecord, user);
    return existing as unknown as MaintenanceRecord & {
      completedDate: Date | null;
      startedAt: Date | null;
      scheduledDate: Date | null;
    };
  }

  private validateStatusTransition(currentStatus: string, newStatus?: string): void {
    if (!newStatus || newStatus === currentStatus) {
      return;
    }
    const allowed = VALID_TRANSITIONS[currentStatus] ?? [];
    if (!allowed.includes(newStatus)) {
      throw new ConflictException(`Invalid status transition: ${currentStatus} -> ${newStatus}`);
    }
  }

  private validateCompletionDate(dto: UpdateMaintenanceDto): void {
    if (!dto.completedDate) {
      return;
    }
    const completed = dto.completedDate.slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);
    if (completed > today) {
      throw new BadRequestException('COMPLETION_DATE_FUTURE');
    }
  }

  private requireStudioId(user: AuthenticatedUser): string {
    if (!user.studioId) {
      throw new ForbiddenException('NO_STUDIO');
    }
    return user.studioId;
  }

  private async verifyBuildingOwnership(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { studioId: true },
    });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }

  private async verifySupplierExists(supplierId: string, studioId: string): Promise<void> {
    const supplier = await this.prisma.client.supplier.findUnique({
      where: { id: supplierId },
      select: { studioId: true, isActive: true },
    });
    if (!supplier || supplier.studioId !== studioId || !supplier.isActive) {
      throw new NotFoundException('SUPPLIER_NOT_FOUND');
    }
  }

  private async assertOwnership(maintenance: MaintenanceRecord, user: AuthenticatedUser): Promise<void> {
    if (user.role === 'superuser') {
      return;
    }
    if (user.role === 'condomino') {
      const buildingIds = await getCondominoBuildingIds(this.prisma, user);
      if (!buildingIds.includes(maintenance.buildingId)) {
        throw new NotFoundException('RESOURCE_NOT_FOUND');
      }
      return;
    }
    if (!user.studioId || maintenance.building?.studioId !== user.studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async buildListWhere(
    user: AuthenticatedUser,
    query: ListMaintenancesQueryDto,
  ): Promise<Record<string, unknown>> {
    const where: Record<string, unknown> = {};
    await applyMaintenanceScopeFilter(this.prisma, where, user);
    applyScalarFilters(where, query);
    applySearchFilter(where, query.search);
    return where;
  }
}

function applyScalarFilters(where: Record<string, unknown>, query: ListMaintenancesQueryDto): void {
  const keys = ['buildingId', 'status', 'priority', 'category', 'supplierId', 'kind'] as const;
  for (const key of keys) {
    const value = query[key];
    if (value) {
      where[key] = value;
    }
  }
}

function applySearchFilter(where: Record<string, unknown>, search: string | undefined): void {
  if (!search) {
    return;
  }
  where.OR = [
    { title: { contains: search, mode: 'insensitive' } },
    { description: { contains: search, mode: 'insensitive' } },
  ];
}
