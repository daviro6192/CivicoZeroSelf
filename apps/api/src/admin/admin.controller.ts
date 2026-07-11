import { Controller, Query, Param, Body, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/types';
import {
  ControllerDefine,
  EmailQueueStatsDto,
  EmailJobResponseDto,
  AdminStudioResponseDto,
  AdminDashboardDto,
  AdminAiUsageDto,
  AdminAiUsageQueryDto,
  AiQueueStatsDto,
  AiQueueJobDto,
  AdminSubscriptionDto,
  AdminPaymentDto,
  SystemMetricsResponseDto,
  AdminActivityLogDto,
  AdminActivityLogQueryDto,
  AiQuotaOverrideDto,
  AiQuotaOverrideResponseDto,
  InviteSuperuserDto,
  AdminSuperuserDto,
} from '@civicozero/shared';
import { AdminService } from './admin.service';
import { AdminMetricsService } from './admin-metrics.service';
import { AdminAiService } from './admin-ai.service';
import { AdminImpersonateService } from './admin-impersonate.service';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly metricsService: AdminMetricsService,
    private readonly aiService: AdminAiService,
    private readonly impersonateService: AdminImpersonateService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'dashboard',
    summary: 'get admin dashboard stats (super-admin)',
    roles: ['superuser'],
    response: AdminDashboardDto,
  })
  async getDashboard(): Promise<AdminDashboardDto> {
    return this.adminService.getDashboard();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'studios',
    summary: 'list all studios with details (super-admin)',
    roles: ['superuser'],
    response: AdminStudioResponseDto,
  })
  async listStudios(): Promise<AdminStudioResponseDto[]> {
    return this.adminService.listStudios();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'studios/:id',
    summary: 'get studio detail (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'studio id' } },
    response: AdminStudioResponseDto,
    errors: [404],
  })
  async getStudio(@Param('id') id: string): Promise<AdminStudioResponseDto> {
    return this.adminService.getStudio(id);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'studios/:id/reset-password',
    summary: 'send password reset email to studio admin (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'studio id' } },
    errors: [404],
  })
  async resetStudioAdminPassword(@Param('id') id: string): Promise<{ message: string }> {
    await this.adminService.resetStudioAdminPassword(id);
    return { message: 'Password reset email sent' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'studios/:id/impersonate',
    summary: 'impersonate the active admin of a studio (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'studio id' } },
    errors: [403, 404],
  })
  async impersonateStudio(
    @Req() req: Request,
    @Param('id') id: string,
  ): Promise<{ accessToken: string; refreshToken: string; targetUserEmail: string }> {
    const user = req.user as AuthenticatedUser;
    const ip = req.ip ?? '';
    const userAgent = (req.headers['user-agent']) ?? '';
    return this.impersonateService.impersonateStudio(user.id, id, ip, userAgent);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'superusers',
    summary: 'list all superusers (super-admin)',
    roles: ['superuser'],
    response: AdminSuperuserDto,
  })
  async listSuperusers(): Promise<AdminSuperuserDto[]> {
    return (await this.adminService.listSuperusers()) as unknown as AdminSuperuserDto[];
  }

  @ControllerDefine({
    method: 'POST',
    path: 'superusers/invite',
    summary: 'invite a new superuser, sends password setup link via email',
    roles: ['superuser'],
    request: InviteSuperuserDto,
    errors: [409],
  })
  async inviteSuperuser(@Body() dto: InviteSuperuserDto): Promise<{ message: string }> {
    await this.adminService.inviteSuperuser(dto);
    return { message: 'Superuser invited, password setup link sent' };
  }

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue',
    summary: 'get global email queue stats (super-admin)',
    roles: ['superuser'],
    response: EmailQueueStatsDto,
  })
  async getEmailQueueStats(): Promise<EmailQueueStatsDto> {
    return this.adminService.getEmailQueueStats() as unknown as Promise<EmailQueueStatsDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue/by-studio',
    summary: 'get email queue stats grouped by studio',
    roles: ['superuser'],
  })
  async getEmailQueueStatsByStudio(): Promise<Record<string, Record<string, number>>> {
    return this.adminService.getEmailQueueStatsByStudio();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'ai-usage',
    summary: 'list AI usage aggregated per studio (super-admin)',
    roles: ['superuser'],
    response: AdminAiUsageDto,
  })
  async listAiUsage(@Query() query: AdminAiUsageQueryDto): Promise<AdminAiUsageDto[]> {
    return this.aiService.listAiUsage(query.month);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue/jobs',
    summary: 'list recent email queue jobs (super-admin)',
    roles: ['superuser'],
    response: EmailJobResponseDto,
  })
  async listEmailQueueJobs(): Promise<EmailJobResponseDto[]> {
    return this.adminService.listEmailQueueJobs();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'ai-queue',
    summary: 'get global AI queue stats (super-admin)',
    roles: ['superuser'],
    response: AiQueueStatsDto,
  })
  async getAiQueueStats(): Promise<AiQueueStatsDto> {
    return this.aiService.getAiQueueStats();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'ai-queue/jobs',
    summary: 'list recent AI queue jobs (super-admin)',
    roles: ['superuser'],
    response: AiQueueJobDto,
  })
  async listAiQueueJobs(): Promise<AiQueueJobDto[]> {
    return this.aiService.listAiQueueJobs();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'subscriptions',
    summary: 'list all subscriptions across studios (super-admin)',
    roles: ['superuser'],
    response: AdminSubscriptionDto,
  })
  async listSubscriptions(): Promise<AdminSubscriptionDto[]> {
    return this.adminService.listSubscriptions();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'payments',
    summary: 'list all payments across studios (super-admin)',
    roles: ['superuser'],
    response: AdminPaymentDto,
  })
  async listPayments(): Promise<AdminPaymentDto[]> {
    return this.adminService.listPayments();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'system-metrics',
    summary: 'get system metrics and service health (super-admin)',
    roles: ['superuser'],
    response: SystemMetricsResponseDto,
  })
  async getSystemMetrics(): Promise<SystemMetricsResponseDto> {
    return this.metricsService.getSystemMetrics();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'activity-log',
    summary: 'list global admin activity log entries (super-admin)',
    roles: ['superuser'],
    response: AdminActivityLogDto,
  })
  async listActivityLog(@Query() query: AdminActivityLogQueryDto): Promise<AdminActivityLogDto[]> {
    return this.adminService.listActivityLog(query.limit);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'studios/:id/ai-quota-override',
    summary: 'create an AI quota override for a studio (super-admin)',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'studio id' } },
    request: AiQuotaOverrideDto,
    response: AiQuotaOverrideResponseDto,
    errors: [400, 404],
  })
  async createAiQuotaOverride(
    @Param('id') id: string,
    @Body() dto: AiQuotaOverrideDto,
    @Req() req: Request,
  ): Promise<AiQuotaOverrideResponseDto> {
    const user = req.user as AuthenticatedUser;
    return this.aiService.createAiQuotaOverride(id, dto, user.id);
  }
}
