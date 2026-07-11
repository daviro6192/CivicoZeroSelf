import { Controller, Body, Req, Param, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  EmailTemplateResponseDto,
  ListEmailJobsQueryDto,
  EmailJobResponseDto,
  EmailQueueStatsDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { StudioEmailService } from './studio-email.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('studio')
export class StudioEmailController {
  constructor(private readonly emailService: StudioEmailService) {}

  // ---- SMTP ----

  @ControllerDefine({
    method: 'POST',
    path: 'smtp/test',
    summary: 'test SMTP connection',
    roles: ['admin'],
    errors: [400],
  })
  async testSmtpConnection(@Req() req: Request): Promise<{ success: boolean; error?: string }> {
    return this.emailService.testSmtpConnection(getStudioId(req));
  }

  // ---- Email Templates ----

  @ControllerDefine({
    method: 'GET',
    path: 'templates',
    summary: 'list email templates',
    roles: ['admin'],
    response: EmailTemplateResponseDto,
  })
  async listTemplates(@Req() req: Request): Promise<EmailTemplateResponseDto[]> {
    return this.emailService.listTemplates(getStudioId(req)) as unknown as Promise<EmailTemplateResponseDto[]>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'templates/:slug',
    summary: 'get email template by slug',
    roles: ['admin'],
    params: { slug: { type: 'string', description: 'template slug' } },
    response: EmailTemplateResponseDto,
    errors: [404],
  })
  async getTemplate(@Req() req: Request, @Param('slug') slug: string): Promise<EmailTemplateResponseDto> {
    return this.emailService.getTemplate(getStudioId(req), slug) as unknown as Promise<EmailTemplateResponseDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'templates',
    summary: 'create email template',
    roles: ['admin'],
    request: CreateEmailTemplateDto,
    response: EmailTemplateResponseDto,
    errors: [409],
  })
  async createTemplate(@Req() req: Request, @Body() dto: CreateEmailTemplateDto): Promise<EmailTemplateResponseDto> {
    return this.emailService.createTemplate(getStudioId(req), dto) as unknown as Promise<EmailTemplateResponseDto>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'templates/:slug',
    summary: 'update email template',
    roles: ['admin'],
    params: { slug: { type: 'string', description: 'template slug' } },
    request: UpdateEmailTemplateDto,
    response: EmailTemplateResponseDto,
    errors: [404],
  })
  async updateTemplate(
    @Req() req: Request,
    @Param('slug') slug: string,
    @Body() dto: UpdateEmailTemplateDto,
  ): Promise<EmailTemplateResponseDto> {
    return this.emailService.updateTemplate(
      getStudioId(req),
      slug,
      dto,
    ) as unknown as Promise<EmailTemplateResponseDto>;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'templates/:slug',
    summary: 'delete email template',
    roles: ['admin'],
    params: { slug: { type: 'string', description: 'template slug' } },
    errors: [404],
  })
  async deleteTemplate(@Req() req: Request, @Param('slug') slug: string): Promise<{ message: string }> {
    await this.emailService.deleteTemplate(getStudioId(req), slug);
    return { message: 'Template deleted' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'templates/:slug/test',
    summary: 'send test email with template',
    roles: ['admin'],
    params: { slug: { type: 'string', description: 'template slug' } },
    errors: [404],
  })
  async testTemplate(
    @Req() req: Request,
    @Param('slug') slug: string,
    @Body() body: { recipientEmail: string },
  ): Promise<{ message: string }> {
    return this.emailService.testTemplate(getStudioId(req), slug, body.recipientEmail);
  }

  // ---- Email Queue ----

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue',
    summary: 'list email jobs with pagination and filters',
    roles: ['admin'],
    response: EmailJobResponseDto,
  })
  async listEmailJobs(
    @Req() req: Request,
    @Query() query: ListEmailJobsQueryDto,
  ): Promise<PaginatedResponseDto<EmailJobResponseDto>> {
    return this.emailService.listEmailJobs(getStudioId(req), query) as unknown as Promise<
      PaginatedResponseDto<EmailJobResponseDto>
    >;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue/stats',
    summary: 'get email queue statistics',
    roles: ['admin'],
    response: EmailQueueStatsDto,
  })
  async getEmailQueueStats(@Req() req: Request): Promise<EmailQueueStatsDto> {
    return this.emailService.getEmailQueueStats(getStudioId(req)) as unknown as Promise<EmailQueueStatsDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'email-queue/:jobId',
    summary: 'get email job detail',
    roles: ['admin'],
    params: { jobId: { type: 'uuid', description: 'email job id' } },
    response: EmailJobResponseDto,
    errors: [404],
  })
  async getEmailJob(@Req() req: Request, @Param('jobId') jobId: string): Promise<EmailJobResponseDto> {
    return this.emailService.getEmailJob(getStudioId(req), jobId) as unknown as Promise<EmailJobResponseDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'email-queue/:jobId/retry',
    summary: 'retry a failed email job',
    roles: ['admin'],
    params: { jobId: { type: 'uuid', description: 'email job id' } },
    errors: [400, 404],
  })
  async retryEmailJob(@Req() req: Request, @Param('jobId') jobId: string): Promise<{ message: string }> {
    return this.emailService.retryEmailJob(getStudioId(req), jobId);
  }
}
