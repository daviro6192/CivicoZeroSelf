import { Body, Controller, Param, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import {
  AccessRequestResponseDto,
  ApproveAccessRequestDto,
  ControllerDefine,
  GenerateBuildingQrResponseDto,
  ListAccessRequestsQueryDto,
  PaginatedResponseDto,
  RejectAccessRequestDto,
} from '@civicozero/shared';
import { BuildingAccessRequestsService } from './building-access-requests.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller()
export class BuildingAccessRequestsController {
  constructor(private readonly service: BuildingAccessRequestsService) {}

  @ControllerDefine({
    method: 'POST',
    path: 'buildings/:id/access-qr',
    summary: 'generate or rotate the building access qr token',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'building id' } },
    response: GenerateBuildingQrResponseDto,
    errors: [404],
  })
  async generateQr(@Req() req: Request, @Param('id') buildingId: string): Promise<GenerateBuildingQrResponseDto> {
    return this.service.generateQr(buildingId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: 'buildings/:id/access-requests',
    summary: 'list access requests for a building',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'building id' } },
    response: AccessRequestResponseDto,
    errors: [404],
  })
  async list(
    @Req() req: Request,
    @Param('id') buildingId: string,
    @Query() query: ListAccessRequestsQueryDto,
  ): Promise<PaginatedResponseDto<AccessRequestResponseDto>> {
    return this.service.list(buildingId, getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'access-requests/:id',
    summary: 'get a single access request',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'access request id' } },
    response: AccessRequestResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('id') id: string): Promise<AccessRequestResponseDto> {
    return this.service.get(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: 'access-requests/:id/approve',
    summary: 'approve an access request and create the condomino',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'access request id' } },
    request: ApproveAccessRequestDto,
    response: AccessRequestResponseDto,
    errors: [400, 404, 409],
  })
  async approve(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: ApproveAccessRequestDto,
  ): Promise<AccessRequestResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.service.approve(id, getStudioId(req), user.id, dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'access-requests/:id/reject',
    summary: 'reject an access request',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'access request id' } },
    request: RejectAccessRequestDto,
    response: AccessRequestResponseDto,
    errors: [404, 409],
  })
  async reject(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: RejectAccessRequestDto,
  ): Promise<AccessRequestResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.service.reject(id, getStudioId(req), user.id, dto);
  }
}
