import { Controller, Req, Param, Query, Body } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateCommunicationDto,
  UpdateCommunicationDto,
  CommunicationResponseDto,
  CommunicationMessageDto,
  CreateCommunicationMessageDto,
  ListCommunicationsQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { CommunicationsService } from './communications.service';
import { CommunicationsMessagesService } from './communications.messages.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as { studioId?: string };
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleCommunications')
@Controller('communications')
export class CommunicationsController {
  constructor(
    private readonly communicationsService: CommunicationsService,
    private readonly messagesService: CommunicationsMessagesService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'received',
    summary: 'list communications received by the authenticated condomino',
    allAuthenticated: true,
    response: CommunicationResponseDto,
  })
  async listReceived(
    @Req() req: Request,
    @Query() query: ListCommunicationsQueryDto,
  ): Promise<PaginatedResponseDto<CommunicationResponseDto>> {
    return this.communicationsService.listForCondomino(req.user as AuthenticatedUser, query);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list communications with filters',
    roles: ['admin', 'staff'],
    response: CommunicationResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListCommunicationsQueryDto,
  ): Promise<PaginatedResponseDto<CommunicationResponseDto>> {
    return this.communicationsService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new communication draft',
    roles: ['admin', 'staff'],
    request: CreateCommunicationDto,
    response: CommunicationResponseDto,
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateCommunicationDto): Promise<CommunicationResponseDto> {
    return this.communicationsService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':id',
    summary: 'get communication detail',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    response: CommunicationResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('id') id: string): Promise<CommunicationResponseDto> {
    return this.communicationsService.get(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id',
    summary: 'update a draft communication',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    request: UpdateCommunicationDto,
    response: CommunicationResponseDto,
    errors: [400, 404],
  })
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateCommunicationDto,
  ): Promise<CommunicationResponseDto> {
    return this.communicationsService.update(id, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':id',
    summary: 'delete a draft communication',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    errors: [400, 404],
  })
  async remove(@Req() req: Request, @Param('id') id: string): Promise<void> {
    return this.communicationsService.remove(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id/approve',
    summary: 'approve a draft communication',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    response: CommunicationResponseDto,
    errors: [400, 404],
  })
  async approve(@Req() req: Request, @Param('id') id: string): Promise<CommunicationResponseDto> {
    return this.communicationsService.approve(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id/approve-send',
    summary: 'approve and send a communication in one step',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    response: CommunicationResponseDto,
    errors: [400, 404],
  })
  async approveSend(@Req() req: Request, @Param('id') id: string): Promise<CommunicationResponseDto> {
    await this.communicationsService.approve(id, getStudioId(req));
    return this.communicationsService.sendApproved(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id/cancel',
    summary: 'cancel a draft or approved communication',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'communication id' } },
    response: CommunicationResponseDto,
    errors: [400, 404],
  })
  async cancel(@Req() req: Request, @Param('id') id: string): Promise<CommunicationResponseDto> {
    return this.communicationsService.cancel(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':id/messages',
    summary: 'list messages of a communication (admin/staff or condomino recipient)',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'communication id' } },
    response: CommunicationMessageDto,
    errors: [403, 404],
  })
  async listMessages(@Req() req: Request, @Param('id') id: string): Promise<CommunicationMessageDto[]> {
    return this.messagesService.list(id, req.user as AuthenticatedUser);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/messages',
    summary: 'add a chat message to a communication (admin/staff or condomino recipient)',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'communication id' } },
    request: CreateCommunicationMessageDto,
    response: CommunicationMessageDto,
    errors: [400, 403, 404],
  })
  async addMessage(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: CreateCommunicationMessageDto,
  ): Promise<CommunicationMessageDto> {
    return this.messagesService.add(id, req.user as AuthenticatedUser, dto);
  }
}
