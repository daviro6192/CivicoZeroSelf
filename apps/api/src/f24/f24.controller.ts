import { Controller, Req, Res, Param, Body, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ControllerDefine,
  F24PendingResponseDto,
  GetF24PendingQueryDto,
  GenerateF24Dto,
  F24ResponseDto,
  ListF24QueryDto,
  MarkF24PaidDto,
  F24AlertsResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { F24Service } from './f24.service';
import { F24StateService } from './f24-state.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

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

@PlanFeature('moduleFinance')
@Controller('f24')
export class F24Controller {
  constructor(
    private readonly f24Service: F24Service,
    private readonly stateService: F24StateService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'pending',
    summary: 'pending withholdings of a building grouped by payment month, with threshold status',
    roles: ['admin', 'staff'],
    response: F24PendingResponseDto,
    errors: [404],
  })
  async getPending(@Req() req: Request, @Query() query: GetF24PendingQueryDto): Promise<F24PendingResponseDto> {
    return this.f24Service.getPending(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'generate',
    summary: 'generate an F24 from the pending withholdings, optionally excluding suppliers',
    roles: ['admin', 'staff'],
    request: GenerateF24Dto,
    response: F24ResponseDto,
    errors: [400, 404],
  })
  async generate(@Req() req: Request, @Body() dto: GenerateF24Dto): Promise<F24ResponseDto> {
    return this.f24Service.generate(getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'alerts',
    summary: 'unpaid f24 due or close to due for the whole studio',
    roles: ['admin', 'staff'],
    response: F24AlertsResponseDto,
  })
  async getAlerts(@Req() req: Request): Promise<F24AlertsResponseDto> {
    return this.stateService.getAlerts(getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':f24Id/mark-downloaded',
    summary: 'mark the f24 as downloaded (idempotent on later states)',
    roles: ['admin', 'staff'],
    params: { f24Id: { type: 'uuid', description: 'f24 id' } },
    response: F24ResponseDto,
    errors: [404],
  })
  async markDownloaded(@Req() req: Request, @Param('f24Id') f24Id: string): Promise<F24ResponseDto> {
    return this.stateService.markDownloaded(f24Id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':f24Id/mark-paid',
    summary: 'mark the f24 as manually paid',
    roles: ['admin', 'staff'],
    params: { f24Id: { type: 'uuid', description: 'f24 id' } },
    request: MarkF24PaidDto,
    response: F24ResponseDto,
    errors: [404, 409],
  })
  async markPaid(
    @Req() req: Request,
    @Param('f24Id') f24Id: string,
    @Body() dto: MarkF24PaidDto,
  ): Promise<F24ResponseDto> {
    return this.stateService.markPaid(f24Id, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':f24Id/tracciato',
    summary: 'download the telematic tracciato as a .f24 text file',
    roles: ['admin', 'staff'],
    params: { f24Id: { type: 'uuid', description: 'f24 id' } },
    errors: [404],
  })
  async downloadTracciato(@Req() req: Request, @Param('f24Id') f24Id: string, @Res() res: Response): Promise<void> {
    const { content, fileName } = await this.f24Service.getTracciato(f24Id, getStudioId(req));
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(content);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list generated f24 models with filters',
    roles: ['admin', 'staff'],
    response: F24ResponseDto,
  })
  async list(@Req() req: Request, @Query() query: ListF24QueryDto): Promise<PaginatedResponseDto<F24ResponseDto>> {
    return this.f24Service.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':f24Id',
    summary: 'get f24 detail with aggregated lines',
    roles: ['admin', 'staff'],
    params: { f24Id: { type: 'uuid', description: 'f24 id' } },
    response: F24ResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('f24Id') f24Id: string): Promise<F24ResponseDto> {
    return this.f24Service.get(f24Id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':f24Id',
    summary: 'delete a not-yet-downloaded f24, releasing its withholdings',
    roles: ['admin'],
    params: { f24Id: { type: 'uuid', description: 'f24 id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('f24Id') f24Id: string): Promise<{ message: string }> {
    await this.f24Service.delete(f24Id, getStudioId(req));
    return { message: 'F24 deleted' };
  }
}
