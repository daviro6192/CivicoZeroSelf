import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  MaintenanceResponseDto,
  ListMaintenancesQueryDto,
  PaginatedResponseDto,
  BulkCreateMaintenanceDto,
  BulkCreateMaintenanceResponseDto,
} from '@civicozero/shared';
import { MaintenancesService } from './maintenances.service';
import { AuthenticatedUser } from '../auth/types';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@Controller('maintenances')
export class MaintenancesController {
  constructor(private readonly maintenancesService: MaintenancesService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list maintenances with filters',
    allAuthenticated: true,
    response: MaintenanceResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListMaintenancesQueryDto,
  ): Promise<PaginatedResponseDto<MaintenanceResponseDto>> {
    return this.maintenancesService.list(getUser(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new maintenance',
    roles: ['admin', 'staff'],
    request: CreateMaintenanceDto,
    response: MaintenanceResponseDto,
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateMaintenanceDto): Promise<MaintenanceResponseDto> {
    return this.maintenancesService.create(getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'bulk',
    summary: 'bulk create maintenances from parsed spreadsheet',
    roles: ['admin', 'staff'],
    request: BulkCreateMaintenanceDto,
    response: BulkCreateMaintenanceResponseDto,
    errors: [400, 404],
  })
  async createBulk(
    @Req() req: Request,
    @Body() dto: BulkCreateMaintenanceDto,
  ): Promise<BulkCreateMaintenanceResponseDto> {
    return this.maintenancesService.createBulk(getUser(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':maintenanceId',
    summary: 'get maintenance detail',
    allAuthenticated: true,
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    response: MaintenanceResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('maintenanceId') maintenanceId: string): Promise<MaintenanceResponseDto> {
    return this.maintenancesService.get(maintenanceId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':maintenanceId',
    summary: 'update maintenance data',
    roles: ['admin', 'staff'],
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    request: UpdateMaintenanceDto,
    response: MaintenanceResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
    @Body() dto: UpdateMaintenanceDto,
  ): Promise<MaintenanceResponseDto> {
    return this.maintenancesService.update(maintenanceId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':maintenanceId',
    summary: 'delete a maintenance',
    roles: ['admin'],
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('maintenanceId') maintenanceId: string): Promise<{ message: string }> {
    await this.maintenancesService.delete(maintenanceId, getUser(req));
    return { message: 'Maintenance deleted' };
  }
}
