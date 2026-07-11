import { Controller, Req, Param, Body } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  AssemblyResponseDto,
  CreateResolutionDto,
  ResolutionResponseDto,
  RsvpDto,
  UpdateResolutionDto,
} from '@civicozero/shared';
import { AssembliesParticipantsService } from './assemblies.participants.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleAssemblies')
@Controller('assemblies')
export class AssembliesResolutionsController {
  constructor(private readonly participantsService: AssembliesParticipantsService) {}

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/resolutions',
    summary: 'create a resolution with automatic approval calculation',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: CreateResolutionDto,
    response: ResolutionResponseDto,
    errors: [404, 409],
  })
  async createResolution(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: CreateResolutionDto,
  ): Promise<ResolutionResponseDto> {
    return this.participantsService.createResolution(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId/resolutions/:resolutionId',
    summary: 'update a resolution and recompute approval',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      resolutionId: { type: 'uuid', description: 'resolution id' },
    },
    request: UpdateResolutionDto,
    response: ResolutionResponseDto,
    errors: [404, 409],
  })
  async updateResolution(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('resolutionId') resolutionId: string,
    @Body() dto: UpdateResolutionDto,
  ): Promise<ResolutionResponseDto> {
    return this.participantsService.updateResolution(assemblyId, resolutionId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':assemblyId/resolutions/:resolutionId',
    summary: 'delete a resolution',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      resolutionId: { type: 'uuid', description: 'resolution id' },
    },
    errors: [404, 409],
  })
  async deleteResolution(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('resolutionId') resolutionId: string,
  ): Promise<void> {
    return this.participantsService.deleteResolution(assemblyId, resolutionId, getUser(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/rsvp',
    summary: 'condomino rsvp to a convoked assembly',
    roles: ['condomino'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: RsvpDto,
    response: AssemblyResponseDto,
    errors: [400, 404, 409],
  })
  async rsvp(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: RsvpDto,
  ): Promise<AssemblyResponseDto> {
    return this.participantsService.rsvp(assemblyId, getUser(req), dto);
  }
}
