import { Controller, Req, Param } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, StudioDashboardDto, BuildingDashboardDto } from '@civicozero/shared';
import { DashboardService } from './dashboard.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'get studio dashboard overview',
    roles: ['admin', 'staff'],
    response: StudioDashboardDto,
  })
  async getStudioDashboard(@Req() req: Request): Promise<Record<string, unknown>> {
    return (await this.dashboardService.getStudioDashboard(getStudioId(req))) as unknown as Record<string, unknown>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'buildings/:buildingId',
    summary: 'get building dashboard overview',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    response: BuildingDashboardDto,
    errors: [404],
  })
  async getBuildingDashboard(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
  ): Promise<Record<string, unknown>> {
    return (await this.dashboardService.getBuildingDashboard(buildingId, getStudioId(req))) as unknown as Record<
      string,
      unknown
    >;
  }
}
