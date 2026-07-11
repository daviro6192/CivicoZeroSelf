import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateCommonPropertyDto,
  UpdateCommonPropertyDto,
  ListCommonPropertiesQueryDto,
  CommonPropertyResponseDto,
  ImuSummaryQueryDto,
  ImuSummaryResponseDto,
  GenerateImuF24Dto,
  F24ResponseDto,
} from '@civicozero/shared';
import { ImuService } from './imu.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): { id: string; studioId: string } {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return { id: user.id, studioId: user.studioId };
}

@PlanFeature('moduleFinance')
@Controller('imu')
export class ImuController {
  constructor(private readonly service: ImuService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'common-properties',
    summary: 'list the taxable common properties of a building with computed imu',
    roles: ['admin', 'staff'],
    response: CommonPropertyResponseDto,
    errors: [404],
  })
  async list(@Req() req: Request, @Query() query: ListCommonPropertiesQueryDto): Promise<CommonPropertyResponseDto[]> {
    return this.service.list(getUser(req).studioId, query);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'common-properties',
    summary: 'register a taxable common property (rendita, category, ownership, rate)',
    roles: ['admin', 'staff'],
    request: CreateCommonPropertyDto,
    response: CommonPropertyResponseDto,
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateCommonPropertyDto): Promise<CommonPropertyResponseDto> {
    return this.service.create(getUser(req).studioId, dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'common-properties/:propertyId',
    summary: 'update a taxable common property',
    roles: ['admin', 'staff'],
    params: { propertyId: { type: 'uuid', description: 'property id' } },
    request: UpdateCommonPropertyDto,
    response: CommonPropertyResponseDto,
    errors: [400, 404],
  })
  async update(
    @Req() req: Request,
    @Param('propertyId') propertyId: string,
    @Body() dto: UpdateCommonPropertyDto,
  ): Promise<CommonPropertyResponseDto> {
    return this.service.update(propertyId, getUser(req).studioId, dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'common-properties/:propertyId',
    summary: 'delete a taxable common property',
    roles: ['admin'],
    params: { propertyId: { type: 'uuid', description: 'property id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('propertyId') propertyId: string): Promise<{ message: string }> {
    await this.service.delete(propertyId, getUser(req).studioId);
    return { message: 'Property deleted' };
  }

  @ControllerDefine({
    method: 'GET',
    path: 'summary',
    summary: 'imu totals with acconto/saldo deadlines and millesimal split per unit',
    roles: ['admin', 'staff'],
    response: ImuSummaryResponseDto,
    errors: [404],
  })
  async summary(@Req() req: Request, @Query() query: ImuSummaryQueryDto): Promise<ImuSummaryResponseDto> {
    return this.service.getSummary(getUser(req).studioId, query);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'f24',
    summary: 'generate the debit f24 for the imu installment (tributo 3918)',
    roles: ['admin', 'staff'],
    request: GenerateImuF24Dto,
    response: F24ResponseDto,
    errors: [400, 404],
  })
  async generateF24(@Req() req: Request, @Body() dto: GenerateImuF24Dto): Promise<F24ResponseDto> {
    const user = getUser(req);
    return this.service.generateF24(user.studioId, user.id, dto);
  }
}
