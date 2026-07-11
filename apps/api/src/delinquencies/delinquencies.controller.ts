import { Controller, Req, Param, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  DelinquencyResponseDto,
  DelinquencySummaryDto,
  ListDelinquenciesQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { DelinquenciesService } from './delinquencies.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleDelinquency')
@Controller('delinquencies')
export class DelinquenciesController {
  constructor(private readonly delinquenciesService: DelinquenciesService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list delinquencies with pagination and filters',
    roles: ['admin', 'staff'],
    response: DelinquencyResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListDelinquenciesQueryDto,
  ): Promise<PaginatedResponseDto<DelinquencyResponseDto>> {
    return this.delinquenciesService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'summary',
    summary: 'get delinquency summary aggregated per building',
    roles: ['admin', 'staff'],
    response: DelinquencySummaryDto,
  })
  async getSummary(@Req() req: Request): Promise<DelinquencySummaryDto[]> {
    return this.delinquenciesService.getSummary(getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':delinquencyId',
    summary: 'get delinquency detail',
    roles: ['admin', 'staff'],
    params: { delinquencyId: { type: 'uuid', description: 'delinquency id' } },
    response: DelinquencyResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('delinquencyId') delinquencyId: string): Promise<DelinquencyResponseDto> {
    return this.delinquenciesService.get(delinquencyId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':delinquencyId/notify',
    summary: 'send delinquency reminder email via queue',
    roles: ['admin', 'staff'],
    params: { delinquencyId: { type: 'uuid', description: 'delinquency id' } },
    errors: [400, 404],
  })
  async notify(@Req() req: Request, @Param('delinquencyId') delinquencyId: string): Promise<{ jobId: string }> {
    return this.delinquenciesService.notify(delinquencyId, getStudioId(req));
  }
}
