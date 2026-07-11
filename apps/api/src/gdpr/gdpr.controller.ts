import { Controller, Req, Param, Query, Body } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  ConsentRecordDto,
  CreateConsentRecordDto,
  CookieConsentDto,
  DataExportRequestDto,
  DeletionRequestDto,
  PaginatedQueryDto,
  CONSENT_TYPES,
} from '@civicozero/shared';
import { GdprService } from './gdpr.service';
import { AuthenticatedUser } from '../auth/types';

function getUserId(req: Request): string {
  return (req.user as AuthenticatedUser).id;
}

function getIp(req: Request): string {
  return req.ip || '0.0.0.0';
}

function getUserAgent(req: Request): string {
  return req.headers['user-agent'] ?? 'unknown';
}

@Controller('gdpr')
export class GdprController {
  constructor(private readonly gdprService: GdprService) {}

  @ControllerDefine({
    method: 'POST',
    path: 'consent',
    summary: 'record user consent',
    allAuthenticated: true,
    request: CreateConsentRecordDto,
    response: ConsentRecordDto,
  })
  async recordConsent(@Req() req: Request, @Body() dto: CreateConsentRecordDto): Promise<ConsentRecordDto> {
    return this.gdprService.recordConsent(
      getUserId(req),
      dto,
      getIp(req),
      getUserAgent(req),
    ) as unknown as Promise<ConsentRecordDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'consent',
    summary: 'get my consent records',
    allAuthenticated: true,
    response: ConsentRecordDto,
  })
  async getConsents(@Req() req: Request): Promise<ConsentRecordDto[]> {
    return this.gdprService.getConsents(getUserId(req)) as unknown as Promise<ConsentRecordDto[]>;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'consent/:type',
    summary: 'revoke a consent type',
    allAuthenticated: true,
    params: { type: { type: 'string', description: 'consent type' } },
    response: ConsentRecordDto,
    errors: [404],
  })
  async revokeConsent(@Req() req: Request, @Param('type') type: string): Promise<ConsentRecordDto> {
    if (!CONSENT_TYPES.includes(type as (typeof CONSENT_TYPES)[number])) {
      throw new (await import('@nestjs/common')).BadRequestException('INVALID_CONSENT_TYPE');
    }
    return this.gdprService.revokeConsent(
      getUserId(req),
      type as (typeof CONSENT_TYPES)[number],
    ) as unknown as Promise<ConsentRecordDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'cookies',
    summary: 'record cookie consent (public)',
    isPublic: true,
  })
  async setCookieConsent(@Req() req: Request, @Body() dto: CookieConsentDto): Promise<{ accepted: boolean }> {
    return this.gdprService.setCookieConsent(dto, getIp(req), getUserAgent(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: 'export',
    summary: 'request data export',
    allAuthenticated: true,
    response: DataExportRequestDto,
    errors: [409],
  })
  async requestExport(@Req() req: Request): Promise<DataExportRequestDto> {
    return this.gdprService.requestExport(getUserId(req)) as unknown as Promise<DataExportRequestDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'deletion',
    summary: 'request account deletion',
    allAuthenticated: true,
    response: DeletionRequestDto,
    errors: [409],
  })
  async requestDeletion(@Req() req: Request): Promise<DeletionRequestDto> {
    return this.gdprService.requestDeletion(getUserId(req)) as unknown as Promise<DeletionRequestDto>;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'deletion/:id',
    summary: 'cancel deletion request',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'deletion request id' } },
    errors: [400, 404],
  })
  async cancelDeletion(@Req() req: Request, @Param('id') id: string): Promise<{ cancelled: boolean }> {
    return this.gdprService.cancelDeletion(getUserId(req), id);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'my-requests',
    summary: 'get my export and deletion requests',
    allAuthenticated: true,
  })
  async getMyRequests(@Req() req: Request): Promise<{
    exports: DataExportRequestDto[];
    deletions: DeletionRequestDto[];
  }> {
    return this.gdprService.getMyRequests(getUserId(req)) as unknown as Promise<{
      exports: DataExportRequestDto[];
      deletions: DeletionRequestDto[];
    }>;
  }
}

@Controller('admin')
export class GdprAdminController {
  constructor(private readonly gdprService: GdprService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'data-access-logs/:userId',
    summary: 'get data access logs for a user',
    roles: ['superuser'],
    params: { userId: { type: 'uuid', description: 'target user id' } },
    errors: [403],
  })
  async getAccessLogs(
    @Param('userId') userId: string,
    @Query() query: PaginatedQueryDto,
  ): Promise<{ data: Record<string, unknown>[]; meta: unknown }> {
    return this.gdprService.getAccessLogs(userId, query) as unknown as Promise<{
      data: Record<string, unknown>[];
      meta: unknown;
    }>;
  }
}
