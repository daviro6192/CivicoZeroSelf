import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  ListRatesQueryDto,
  GenerateRatesDto,
  PayRateDto,
  RateResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { RatesService } from './rates.service';
import { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';
import { resolveAccessContext } from '../auth/access-context';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleFinance')
@Controller('rates')
export class RatesController {
  constructor(
    private readonly service: RatesService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list rates with pagination and filters',
    roles: ['admin', 'staff', 'condomino'],
    response: RateResponseDto,
  })
  async list(@Req() req: Request, @Query() query: ListRatesQueryDto): Promise<PaginatedResponseDto<RateResponseDto>> {
    const ctx = await resolveAccessContext(this.prisma, req);
    if (ctx.isCondomino && ctx.condominoId) {
      query.condominoId = ctx.condominoId;
    }
    return this.service.list(ctx.studioId, query);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':id',
    summary: 'get rate detail',
    roles: ['admin', 'staff', 'condomino'],
    params: { id: { type: 'uuid', description: 'rate id' } },
    errors: [404],
  })
  async get(@Req() req: Request, @Param('id') id: string): Promise<RateResponseDto> {
    return this.service.get(id, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: 'generate/:buildingId',
    summary: 'generate quarterly rates for a building',
    roles: ['admin'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [400, 404, 409],
  })
  async generate(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Body() dto: GenerateRatesDto,
  ): Promise<RateResponseDto[]> {
    return this.service.generate(getStudioId(req), buildingId, dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':id/pay',
    summary: 'register a payment on a rate (partial or full)',
    roles: ['admin', 'staff'],
    params: { id: { type: 'uuid', description: 'rate id' } },
    errors: [400, 404],
  })
  async pay(@Req() req: Request, @Param('id') id: string, @Body() dto: PayRateDto): Promise<RateResponseDto> {
    return this.service.pay(id, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'interest/:buildingId',
    summary: 'recalculate late interest for all unpaid rates of a building',
    roles: ['admin'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [404],
  })
  async calculateInterest(@Req() req: Request, @Param('buildingId') buildingId: string): Promise<{ updated: number }> {
    const updated = await this.service.calculateLateInterest(buildingId, getStudioId(req));
    return { updated };
  }
}
