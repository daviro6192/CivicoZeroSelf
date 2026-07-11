import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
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
  UpsertSupplierRatingDto,
  SupplierRatingsResponseDto,
} from '@civicozero/shared';
import { SuppliersService } from './suppliers.service';
import { SupplierRatingsService } from './supplier-ratings.service';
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

@Controller('suppliers')
export class SuppliersController {
  constructor(
    private readonly suppliersService: SuppliersService,
    private readonly ratingsService: SupplierRatingsService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: ':id/ratings',
    summary: 'get supplier ratings (aggregate + own + items if admin/staff)',
    roles: ['admin', 'staff', 'condomino', 'supplier'],
    params: { id: { type: 'uuid', description: 'supplier id' } },
    response: SupplierRatingsResponseDto,
    errors: [404],
  })
  async getRatings(@Req() req: Request, @Param('id') id: string): Promise<SupplierRatingsResponseDto> {
    return this.ratingsService.getRatings(id, req.user as AuthenticatedUser);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id/ratings/me',
    summary: 'upsert own rating for a supplier',
    roles: ['admin', 'staff', 'condomino'],
    params: { id: { type: 'uuid', description: 'supplier id' } },
    request: UpsertSupplierRatingDto,
    response: SupplierRatingsResponseDto,
    errors: [400, 403, 404],
  })
  async upsertOwnRating(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpsertSupplierRatingDto,
  ): Promise<SupplierRatingsResponseDto> {
    return this.ratingsService.upsertOwnRating(id, req.user as AuthenticatedUser, dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':id/ratings/me',
    summary: 'remove own rating for a supplier',
    roles: ['admin', 'staff', 'condomino'],
    params: { id: { type: 'uuid', description: 'supplier id' } },
    response: SupplierRatingsResponseDto,
    errors: [404],
  })
  async deleteOwnRating(@Req() req: Request, @Param('id') id: string): Promise<SupplierRatingsResponseDto> {
    return this.ratingsService.deleteOwnRating(id, req.user as AuthenticatedUser);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list suppliers with pagination, search and filters',
    roles: ['admin', 'staff'],
    response: SupplierResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListSuppliersQueryDto,
  ): Promise<PaginatedResponseDto<SupplierResponseDto>> {
    return this.suppliersService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'me',
    summary: 'get own supplier profile',
    roles: ['supplier'],
    response: SupplierResponseDto,
    errors: [404],
  })
  async getMe(@Req() req: Request): Promise<SupplierResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.suppliersService.getByUserId(user.id, user.studioId ?? undefined);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'me',
    summary: 'update own supplier profile',
    roles: ['supplier'],
    response: SupplierResponseDto,
    errors: [404],
  })
  async updateMe(@Req() req: Request, @Body() dto: UpdateSupplierDto): Promise<SupplierResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.suppliersService.updateByUserId(user.id, user.studioId ?? undefined, dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'me/payments',
    summary: 'list payments received as supplier',
    roles: ['supplier'],
    response: SupplierPaymentDto,
    errors: [404],
  })
  async getMyPayments(@Req() req: Request): Promise<SupplierPaymentDto[]> {
    const user = req.user as AuthenticatedUser;
    return this.suppliersService.getMyPayments(user.id, user.studioId ?? undefined);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'condomino',
    summary: 'list suppliers for condomino (no iban)',
    roles: ['condomino'],
    response: SupplierPublicDto,
  })
  async listForCondomino(
    @Req() req: Request,
    @Query() query: ListSuppliersQueryDto,
  ): Promise<PaginatedResponseDto<SupplierPublicDto>> {
    const ctx = await resolveAccessContext(this.prisma, req);
    return this.suppliersService.listForCondomino(ctx.studioId, query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new supplier or announce a link request if the email is already a supplier user',
    roles: ['admin', 'staff'],
    request: CreateSupplierDto,
    response: SupplierCreateResultDto,
    errors: [400, 409],
  })
  async create(@Req() req: Request, @Body() dto: CreateSupplierDto): Promise<SupplierCreateResultDto> {
    return this.suppliersService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':supplierId',
    summary: 'get supplier detail',
    roles: ['admin', 'staff'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    response: SupplierResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('supplierId') supplierId: string): Promise<SupplierResponseDto> {
    return this.suppliersService.get(supplierId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':supplierId/condomino',
    summary: 'get supplier detail for condomino (no iban)',
    roles: ['condomino'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    response: SupplierPublicDto,
    errors: [404],
  })
  async getForCondomino(@Req() req: Request, @Param('supplierId') supplierId: string): Promise<SupplierPublicDto> {
    const ctx = await resolveAccessContext(this.prisma, req);
    return this.suppliersService.getForCondomino(supplierId, ctx.studioId);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':supplierId',
    summary: 'update supplier data',
    roles: ['admin', 'staff'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    request: UpdateSupplierDto,
    response: SupplierResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('supplierId') supplierId: string,
    @Body() dto: UpdateSupplierDto,
  ): Promise<SupplierResponseDto> {
    return this.suppliersService.update(supplierId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':supplierId/buildings/:buildingId',
    summary: 'link an existing supplier to a building',
    roles: ['admin', 'staff'],
    params: {
      supplierId: { type: 'uuid', description: 'supplier id' },
      buildingId: { type: 'uuid', description: 'building id' },
    },
    response: SupplierResponseDto,
    errors: [404],
  })
  async linkBuilding(
    @Req() req: Request,
    @Param('supplierId') supplierId: string,
    @Param('buildingId') buildingId: string,
  ): Promise<SupplierResponseDto> {
    return this.suppliersService.linkBuilding(supplierId, buildingId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':supplierId/buildings/:buildingId',
    summary: 'unlink a supplier from a building',
    roles: ['admin', 'staff'],
    params: {
      supplierId: { type: 'uuid', description: 'supplier id' },
      buildingId: { type: 'uuid', description: 'building id' },
    },
    response: SupplierResponseDto,
    errors: [404],
  })
  async unlinkBuilding(
    @Req() req: Request,
    @Param('supplierId') supplierId: string,
    @Param('buildingId') buildingId: string,
  ): Promise<SupplierResponseDto> {
    return this.suppliersService.unlinkBuilding(supplierId, buildingId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':supplierId',
    summary: 'deactivate a supplier (soft delete)',
    roles: ['admin'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('supplierId') supplierId: string): Promise<{ message: string }> {
    await this.suppliersService.delete(supplierId, getStudioId(req));
    return { message: 'Supplier deactivated' };
  }

  @ControllerDefine({
    method: 'GET',
    path: ':supplierId/maintenances',
    summary: 'get maintenances for a supplier',
    roles: ['admin', 'staff'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    response: MaintenanceResponseDto,
    errors: [404],
  })
  async getMaintenances(
    @Req() req: Request,
    @Param('supplierId') supplierId: string,
    @Query() query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<MaintenanceResponseDto>> {
    return this.suppliersService.getMaintenances(supplierId, getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':supplierId/transactions',
    summary: 'get transactions for a supplier',
    roles: ['admin', 'staff'],
    params: { supplierId: { type: 'uuid', description: 'supplier id' } },
    response: TransactionResponseDto,
    errors: [404],
  })
  async getTransactions(
    @Req() req: Request,
    @Param('supplierId') supplierId: string,
    @Query() query: PaginatedQueryDto,
  ): Promise<PaginatedResponseDto<TransactionResponseDto>> {
    return this.suppliersService.getTransactions(supplierId, getStudioId(req), query);
  }
}
