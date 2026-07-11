import { Controller, Req, Param, Query, Body, Logger } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  AssemblyResponseDto,
  AssemblyConstraintsDto,
  AttendanceReportDto,
  BulkPresenceUpdateDto,
  CreateAssemblyDto,
  UpdateAssemblyDto,
  StartAssemblyDto,
  UpdateParticipantDto,
  UpdatePresidencyDto,
  ListAssembliesQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { AssembliesService } from './assemblies.service';
import { AssembliesParticipantsService } from './assemblies.participants.service';
import { AssembliesArchiveService } from './assemblies.archive.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleAssemblies')
@Controller('assemblies')
export class AssembliesController {
  private readonly logger = new Logger(AssembliesController.name);

  constructor(
    private readonly service: AssembliesService,
    private readonly participantsService: AssembliesParticipantsService,
    private readonly archiveService: AssembliesArchiveService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'constraints',
    summary: 'get server-side constraints for assembly creation (min date, timezone)',
    roles: ['admin', 'staff'],
    response: AssemblyConstraintsDto,
  })
  getConstraints(): AssemblyConstraintsDto {
    return this.service.getConstraints();
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list assemblies with filters',
    roles: ['admin', 'staff', 'condomino'],
    response: AssemblyResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListAssembliesQueryDto,
  ): Promise<PaginatedResponseDto<AssemblyResponseDto>> {
    return this.service.list(getUser(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create assembly draft with auto-populated participants',
    roles: ['admin', 'staff'],
    request: CreateAssemblyDto,
    response: AssemblyResponseDto,
    errors: [400, 403, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateAssemblyDto): Promise<AssemblyResponseDto> {
    return this.service.create(getUser(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':assemblyId',
    summary: 'get assembly detail with agenda participants and resolutions',
    roles: ['admin', 'staff', 'condomino'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<AssemblyResponseDto> {
    return this.service.get(assemblyId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId',
    summary: 'update assembly draft',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: UpdateAssemblyDto,
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: UpdateAssemblyDto,
  ): Promise<AssemblyResponseDto> {
    return this.service.update(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/convoke',
    summary: 'convoke assembly and send invitations',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyResponseDto,
    errors: [400, 404, 409],
  })
  async convoke(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<AssemblyResponseDto> {
    return this.service.convoke(assemblyId, getUser(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/start',
    summary: 'start assembly and verify quorum',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: StartAssemblyDto,
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async start(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: StartAssemblyDto,
  ): Promise<AssemblyResponseDto> {
    return this.service.start(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/complete',
    summary: 'complete assembly and update linked annual report',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async complete(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<AssemblyResponseDto> {
    const user = getUser(req);
    const result = await this.service.complete(assemblyId, user);
    try {
      await this.archiveService.archiveMinutesOnComplete(assemblyId, user.id);
    } catch (err) {
      this.logger.warn(`Archive minutes failed for ${assemblyId}: ${(err as Error).message}`);
    }
    return result;
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/cancel',
    summary: 'cancel a draft or convoked assembly and notify participants if already convoked',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async cancel(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<AssemblyResponseDto> {
    return this.service.cancel(assemblyId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId/presidency',
    summary: 'set assembly president and secretary',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: UpdatePresidencyDto,
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async setPresidency(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: UpdatePresidencyDto,
  ): Promise<AssemblyResponseDto> {
    return this.service.setPresidency(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':assemblyId/attendance',
    summary: 'get attendance report for a concluded assembly',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AttendanceReportDto,
    errors: [404],
  })
  async attendance(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<AttendanceReportDto> {
    return this.service.getAttendanceReport(assemblyId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId/participants/bulk-presence',
    summary: 'update presence flag for multiple participants in one call (appello)',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: BulkPresenceUpdateDto,
    response: AssemblyResponseDto,
    errors: [400, 404, 409],
  })
  async bulkPresence(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: BulkPresenceUpdateDto,
  ): Promise<AssemblyResponseDto> {
    return this.participantsService.bulkUpdatePresence(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':assemblyId/participants/:participantId',
    summary: 'update participant presence or delegation',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      participantId: { type: 'uuid', description: 'participant id' },
    },
    request: UpdateParticipantDto,
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async updateParticipant(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('participantId') participantId: string,
    @Body() dto: UpdateParticipantDto,
  ): Promise<AssemblyResponseDto> {
    return this.participantsService.updateParticipant(assemblyId, participantId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/participants',
    summary: 'add a participant to a bozza assembly before its start datetime',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyResponseDto,
    errors: [400, 404, 409],
  })
  async addParticipant(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() body: { condominoId: string },
  ): Promise<AssemblyResponseDto> {
    return this.participantsService.addParticipant(assemblyId, getUser(req), body.condominoId);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':assemblyId/participants/:condominoId',
    summary: 'remove a participant from a bozza assembly before its start datetime',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      condominoId: { type: 'uuid', description: 'condomino id' },
    },
    response: AssemblyResponseDto,
    errors: [404, 409],
  })
  async removeParticipant(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('condominoId') condominoId: string,
  ): Promise<AssemblyResponseDto> {
    return this.participantsService.removeParticipant(assemblyId, getUser(req), condominoId);
  }
}
