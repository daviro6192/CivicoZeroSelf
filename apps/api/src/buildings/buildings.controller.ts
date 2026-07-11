import { Controller, Req, Param, Body, Query, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateBuildingDto,
  UpdateBuildingDto,
  ListBuildingsQueryDto,
  BuildingResponseDto,
  BudgetComparisonQueryDto,
  BudgetComparisonResponseDto,
  DelinquencyResponseDto,
  ListDelinquenciesQueryDto,
  PaginatedResponseDto,
  BulkCreateBuildingImportDto,
  BulkCreateBuildingImportResponseDto,
} from '@civicozero/shared';
import { BuildingsService } from './buildings.service';
import { BuildingsBulkImportService } from './buildings-bulk-import.service';
import { DelinquenciesService } from '../delinquencies/delinquencies.service';
import { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { resolveAccessContext } from '../auth/access-context';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

function getUserId(req: Request): string {
  return (req.user as AuthenticatedUser).id;
}

function maskIban(iban: string | null): string | null {
  if (!iban || iban.length < 8) {
    return iban;
  }
  const prefix = iban.slice(0, 4);
  const last4 = iban.slice(-4);
  return `${prefix}${'*'.repeat(Math.max(iban.length - 8, 4))}${last4}`;
}

@Controller('buildings')
export class BuildingsController {
  constructor(
    private readonly buildingsService: BuildingsService,
    private readonly delinquenciesService: DelinquenciesService,
    private readonly bulkImportService: BuildingsBulkImportService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'POST',
    path: ':buildingId/bulk-import',
    summary: 'create units and condomini in bulk from a parsed XLSX file',
    roles: ['admin'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    request: BulkCreateBuildingImportDto,
    response: BulkCreateBuildingImportResponseDto,
    errors: [400, 404],
  })
  async bulkImport(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Body() dto: BulkCreateBuildingImportDto,
  ): Promise<BulkCreateBuildingImportResponseDto> {
    return this.bulkImportService.run(getStudioId(req), buildingId, dto);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list buildings with pagination, search and filters',
    roles: ['admin', 'staff', 'condomino'],
    response: BuildingResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListBuildingsQueryDto,
  ): Promise<PaginatedResponseDto<BuildingResponseDto>> {
    const ctx = await resolveAccessContext(this.prisma, req);
    const result = await this.buildingsService.list(
      ctx.studioId,
      query,
      getUserId(req),
      ctx.isCondomino ? (ctx.buildingId ?? undefined) : undefined,
    );
    if (ctx.isCondomino) {
      for (const b of result.data) {
        b.iban = maskIban(b.iban);
      }
    }
    return result;
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new building',
    roles: ['admin', 'staff'],
    request: CreateBuildingDto,
    response: BuildingResponseDto,
    errors: [400, 403],
  })
  async create(@Req() req: Request, @Body() dto: CreateBuildingDto): Promise<BuildingResponseDto> {
    return this.buildingsService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':buildingId',
    summary: 'get building detail',
    roles: ['admin', 'staff', 'condomino'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    response: BuildingResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('buildingId') buildingId: string): Promise<BuildingResponseDto> {
    const ctx = await resolveAccessContext(this.prisma, req);
    if (ctx.isCondomino && ctx.buildingId !== buildingId) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    const building = await this.buildingsService.get(buildingId, ctx.studioId);
    if (ctx.isCondomino) {
      building.iban = maskIban(building.iban);
    }
    return building;
  }

  @ControllerDefine({
    method: 'POST',
    path: ':buildingId/view',
    summary: 'mark building as viewed by current user (resets notification counter)',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [404],
  })
  async markViewed(@Req() req: Request, @Param('buildingId') buildingId: string): Promise<{ ok: boolean }> {
    await this.buildingsService.markBuildingViewed(getUserId(req), buildingId, getStudioId(req));
    return { ok: true };
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':buildingId',
    summary: 'update building data',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    request: UpdateBuildingDto,
    response: BuildingResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Body() dto: UpdateBuildingDto,
  ): Promise<BuildingResponseDto> {
    return this.buildingsService.update(buildingId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':buildingId',
    summary: 'deactivate a building (soft delete)',
    roles: ['admin'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('buildingId') buildingId: string): Promise<{ message: string }> {
    await this.buildingsService.delete(buildingId, getStudioId(req));
    return { message: 'Building deactivated' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':buildingId/restore',
    summary: 'restore a previously soft-deleted building',
    roles: ['admin'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    response: BuildingResponseDto,
    errors: [403, 404, 409],
  })
  async restore(@Req() req: Request, @Param('buildingId') buildingId: string): Promise<BuildingResponseDto> {
    return this.buildingsService.restore(buildingId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':buildingId/budget',
    summary: 'get budget comparison (preventivo vs consuntivo) for a building and year',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    response: BudgetComparisonResponseDto,
    errors: [404],
  })
  async getBudget(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Query() query: BudgetComparisonQueryDto,
  ): Promise<BudgetComparisonResponseDto> {
    return this.buildingsService.getBudgetComparison(buildingId, getStudioId(req), query.year);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':buildingId/delinquencies',
    summary: 'list delinquencies filtered by building',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    response: DelinquencyResponseDto,
    errors: [404],
  })
  async getDelinquencies(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Query() query: ListDelinquenciesQueryDto,
  ): Promise<PaginatedResponseDto<DelinquencyResponseDto>> {
    query.buildingId = buildingId;
    return this.delinquenciesService.list(getStudioId(req), query);
  }
}
