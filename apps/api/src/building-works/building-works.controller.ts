import { Controller, Req, Res, Param, Body, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ControllerDefine,
  CreateBuildingWorkDto,
  UpdateBuildingWorkDto,
  ListBuildingWorksQueryDto,
  BuildingWorkResponseDto,
  AddWorkPaymentDto,
  WorkDeductionsResponseDto,
} from '@civicozero/shared';
import { BuildingWorksService } from './building-works.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleFinance')
@Controller('building-works')
export class BuildingWorksController {
  constructor(private readonly service: BuildingWorksService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list building works (detrazioni edilizie) of a building',
    roles: ['admin', 'staff'],
    response: BuildingWorkResponseDto,
    errors: [404],
  })
  async list(@Req() req: Request, @Query() query: ListBuildingWorksQueryDto): Promise<BuildingWorkResponseDto[]> {
    return this.service.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a deductible building work (36% or 50%)',
    roles: ['admin', 'staff'],
    request: CreateBuildingWorkDto,
    response: BuildingWorkResponseDto,
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateBuildingWorkDto): Promise<BuildingWorkResponseDto> {
    return this.service.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':workId',
    summary: 'update a building work',
    roles: ['admin', 'staff'],
    params: { workId: { type: 'uuid', description: 'work id' } },
    request: UpdateBuildingWorkDto,
    response: BuildingWorkResponseDto,
    errors: [400, 404],
  })
  async update(
    @Req() req: Request,
    @Param('workId') workId: string,
    @Body() dto: UpdateBuildingWorkDto,
  ): Promise<BuildingWorkResponseDto> {
    return this.service.update(workId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':workId',
    summary: 'delete a building work with its payments',
    roles: ['admin'],
    params: { workId: { type: 'uuid', description: 'work id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('workId') workId: string): Promise<{ message: string }> {
    await this.service.delete(workId, getStudioId(req));
    return { message: 'Work deleted' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':workId/payments',
    summary: 'register a unit payment towards the work',
    roles: ['admin', 'staff'],
    params: { workId: { type: 'uuid', description: 'work id' } },
    request: AddWorkPaymentDto,
    errors: [404],
  })
  async addPayment(
    @Req() req: Request,
    @Param('workId') workId: string,
    @Body() dto: AddWorkPaymentDto,
  ): Promise<{ message: string }> {
    await this.service.addPayment(workId, getStudioId(req), dto);
    return { message: 'Payment registered' };
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':workId/payments/:paymentId',
    summary: 'delete a unit payment',
    roles: ['admin', 'staff'],
    params: {
      workId: { type: 'uuid', description: 'work id' },
      paymentId: { type: 'uuid', description: 'payment id' },
    },
    errors: [404],
  })
  async deletePayment(
    @Req() req: Request,
    @Param('workId') workId: string,
    @Param('paymentId') paymentId: string,
  ): Promise<{ message: string }> {
    await this.service.deletePayment(workId, paymentId, getStudioId(req));
    return { message: 'Payment deleted' };
  }

  @ControllerDefine({
    method: 'GET',
    path: ':workId/deductions',
    summary: 'per-unit deduction report (millesimal share vs paid, delinquents zeroed)',
    roles: ['admin', 'staff'],
    params: { workId: { type: 'uuid', description: 'work id' } },
    response: WorkDeductionsResponseDto,
    errors: [404],
  })
  async getDeductions(@Req() req: Request, @Param('workId') workId: string): Promise<WorkDeductionsResponseDto> {
    return this.service.getDeductions(workId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':workId/export',
    summary: 'download the deductions .txt export',
    roles: ['admin', 'staff'],
    params: { workId: { type: 'uuid', description: 'work id' } },
    errors: [404],
  })
  async export(@Req() req: Request, @Param('workId') workId: string, @Res() res: Response): Promise<void> {
    const { content, fileName } = await this.service.getExport(workId, getStudioId(req));
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(content);
  }
}
