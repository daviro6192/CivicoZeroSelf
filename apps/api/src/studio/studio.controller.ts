import { Controller, Body, Req, Param } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  UpdateStudioDto,
  StudioResponseDto,
  SmtpConfigDto,
  SmtpConfigResponseDto,
  InviteStaffDto,
  StaffResponseDto,
  StudioInviteCondominoDto,
  StudioPlanFeaturesDto,
  StorageQuotaDto,
} from '@civicozero/shared';
import { StudioService } from './studio.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { resolveAccessContext } from '../auth/access-context';

const SUPERUSER_PLAN_FEATURES: StudioPlanFeaturesDto = {
  planId: 'superuser',
  planName: 'Superuser',
  config: {
    maxBuildings: 0,
    maxSessions: 0,
    maxStaff: 0,
    maxStorageMb: 0,
    maxCondomini: 0,
    maxUnits: 0,
    maxAssembliesPerYear: 0,
    maxMaintenancesPerMonth: 0,
    maxSuppliers: 0,
    maxCommunicationsPerMonth: 0,
    maxTemplates: 0,
    moduleFinance: true,
    moduleDelinquency: true,
    moduleAssemblies: true,
    moduleAi: true,
    moduleCommunications: true,
    moduleTicketing: true,
    moduleSmtpCustom: true,
    aiDocumentAnalysis: 0,
    aiBankParsing: 0,
    aiBalanceSummary: 0,
    aiPreventivoSummary: 0,
    aiBulkImport: 0,
    aiBalanceImport: 0,
    aiEntityExtraction: 0,
  },
};

@Controller('studio')
export class StudioController {
  constructor(
    private readonly studioService: StudioService,
    private readonly planFeatures: PlanFeaturesService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'get current studio info',
    roles: ['admin', 'staff', 'condomino'],
    response: StudioResponseDto,
  })
  async getStudio(@Req() req: Request): Promise<StudioResponseDto> {
    const ctx = await resolveAccessContext(this.prisma, req);
    return this.studioService.getStudio(ctx.studioId) as unknown as Promise<StudioResponseDto>;
  }

  @ControllerDefine({
    method: 'PATCH',
    summary: 'update studio settings',
    roles: ['admin'],
    request: UpdateStudioDto,
    response: StudioResponseDto,
  })
  async updateStudio(@Req() req: Request, @Body() dto: UpdateStudioDto): Promise<StudioResponseDto> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.updateStudio(user.studioId, dto) as unknown as Promise<StudioResponseDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'storage',
    summary: 'get current studio storage usage',
    roles: ['admin', 'staff'],
    response: StorageQuotaDto,
  })
  async getStorage(@Req() req: Request): Promise<StorageQuotaDto> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.getStorageUsage(user.studioId) as unknown as Promise<StorageQuotaDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'plan-features',
    summary: 'get current studio plan features (modules, limits, ai quotas)',
    roles: ['admin', 'staff', 'superuser'],
    response: StudioPlanFeaturesDto,
  })
  async getPlanFeatures(@Req() req: Request): Promise<StudioPlanFeaturesDto> {
    const user = req.user as AuthenticatedUser;
    if (user.role === 'superuser') {
      return SUPERUSER_PLAN_FEATURES;
    }
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.planFeatures.get(user.studioId);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'staff',
    summary: 'list studio staff members',
    roles: ['admin'],
    response: StaffResponseDto,
  })
  async getStaff(@Req() req: Request): Promise<StaffResponseDto[]> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.getStaff(user.studioId) as unknown as Promise<StaffResponseDto[]>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'staff',
    summary: 'invite new staff member',
    roles: ['admin'],
    request: InviteStaffDto,
    response: StaffResponseDto,
    errors: [403, 409],
  })
  async inviteStaff(@Req() req: Request, @Body() dto: InviteStaffDto): Promise<StaffResponseDto> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.inviteStaff(user.studioId, dto) as unknown as Promise<StaffResponseDto>;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'staff/:staffId',
    summary: 'deactivate staff member',
    roles: ['admin'],
    params: { staffId: { type: 'uuid', description: 'staff user id' } },
    errors: [403, 404],
  })
  async removeStaff(@Req() req: Request, @Param('staffId') staffId: string): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    await this.studioService.removeStaff(user.studioId, staffId);
    return { message: 'Staff member deactivated' };
  }

  @ControllerDefine({
    method: 'GET',
    path: 'smtp',
    summary: 'get SMTP config (password hidden)',
    roles: ['admin'],
    response: SmtpConfigResponseDto,
  })
  async getSmtpConfig(@Req() req: Request): Promise<SmtpConfigResponseDto | null> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.getSmtpConfig(user.studioId) as unknown as Promise<SmtpConfigResponseDto | null>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'smtp',
    summary: 'update SMTP config',
    roles: ['admin'],
    request: SmtpConfigDto,
    response: SmtpConfigResponseDto,
  })
  async updateSmtpConfig(@Req() req: Request, @Body() dto: SmtpConfigDto): Promise<SmtpConfigResponseDto> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.updateSmtpConfig(user.studioId, dto) as unknown as Promise<SmtpConfigResponseDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'condomini/invite',
    summary: 'invite a new condomino with email and optional QR code',
    roles: ['admin', 'staff'],
    request: StudioInviteCondominoDto,
    errors: [403, 409],
  })
  async inviteCondomino(@Req() req: Request, @Body() dto: StudioInviteCondominoDto): Promise<Record<string, unknown>> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.inviteCondomino(user.studioId, dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'staff/:staffId/resend-invite',
    summary: 'resend staff invite email',
    roles: ['admin'],
    params: { staffId: { type: 'uuid', description: 'staff user id' } },
    errors: [400, 404],
  })
  async resendStaffInvite(@Req() req: Request, @Param('staffId') staffId: string): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    if (!user.studioId) {
      throw new Error('No studio associated');
    }
    return this.studioService.resendStaffInvite(user.studioId, staffId);
  }
}
