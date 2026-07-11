import { Controller, Req, Res, Param, Query, Body, BadRequestException } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ControllerDefine,
  NotificationResponseDto,
  NotificationPreferencesDto,
  ListNotificationsQueryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { NotificationsService } from './notifications.service';
import { UnsubscribeTokenService } from './unsubscribe-token.service';
import { AuthenticatedUser } from '../auth/types';

function getUserId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  return user.id;
}

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly unsubscribeTokens: UnsubscribeTokenService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list notifications for authenticated user',
    allAuthenticated: true,
    response: NotificationResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListNotificationsQueryDto,
  ): Promise<PaginatedResponseDto<NotificationResponseDto>> {
    return this.notificationsService.list(getUserId(req), query) as unknown as Promise<
      PaginatedResponseDto<NotificationResponseDto>
    >;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':id/read',
    summary: 'mark a notification as read',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'notification id' } },
    response: NotificationResponseDto,
    errors: [404],
  })
  async markRead(@Req() req: Request, @Param('id') id: string): Promise<NotificationResponseDto> {
    return this.notificationsService.markRead(getUserId(req), id) as unknown as Promise<NotificationResponseDto>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'read-all',
    summary: 'mark all notifications as read',
    allAuthenticated: true,
  })
  async markAllRead(@Req() req: Request): Promise<{ count: number }> {
    return this.notificationsService.markAllRead(getUserId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: 'unread-count',
    summary: 'get unread notification count',
    allAuthenticated: true,
  })
  async getUnreadCount(@Req() req: Request): Promise<{ count: number }> {
    return this.notificationsService.getUnreadCount(getUserId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: 'preferences',
    summary: 'get notification preferences',
    allAuthenticated: true,
    response: NotificationPreferencesDto,
  })
  async getPreferences(@Req() req: Request): Promise<NotificationPreferencesDto[]> {
    return this.notificationsService.getPreferences(getUserId(req)) as unknown as Promise<NotificationPreferencesDto[]>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'preferences',
    summary: 'update notification preferences',
    allAuthenticated: true,
    response: NotificationPreferencesDto,
    errors: [400],
  })
  async updatePreferences(
    @Req() req: Request,
    @Body() prefs: NotificationPreferencesDto[],
  ): Promise<NotificationPreferencesDto[]> {
    return this.notificationsService.updatePreferences(getUserId(req), prefs) as unknown as Promise<
      NotificationPreferencesDto[]
    >;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'preferences/unsubscribe',
    summary: 'one-click email unsubscribe (RFC 8058)',
    isPublic: true,
    query: { token: { type: 'string', required: true, description: 'HMAC unsubscribe token' } },
    errors: [400],
  })
  async unsubscribePost(@Query('token') token: string): Promise<{ message: string }> {
    const payload = this.unsubscribeTokens.verify(token);
    if (!payload) {
      throw new BadRequestException('INVALID_UNSUBSCRIBE_TOKEN');
    }
    await this.notificationsService.unsubscribeEmail(payload.userId, payload.notificationType);
    return { message: 'Unsubscribed' };
  }

  @ControllerDefine({
    method: 'GET',
    path: 'preferences/unsubscribe',
    summary: 'browser email unsubscribe link',
    isPublic: true,
    query: { token: { type: 'string', required: true, description: 'HMAC unsubscribe token' } },
    errors: [400],
  })
  async unsubscribeGet(@Query('token') token: string, @Res() res: Response): Promise<void> {
    const payload = this.unsubscribeTokens.verify(token);
    if (!payload) {
      res.status(400).type('text/html').send(buildUnsubscribePage(false));
      return;
    }
    await this.notificationsService.unsubscribeEmail(payload.userId, payload.notificationType);
    res.status(200).type('text/html').send(buildUnsubscribePage(true, payload.notificationType));
  }
}

function buildUnsubscribePage(success: boolean, notificationType?: string): string {
  const title = success ? 'Disiscrizione confermata' : 'Link di disiscrizione non valido';
  const message = success
    ? `Non riceverai più email per le notifiche di tipo "${notificationType ?? ''}". Puoi gestire le preferenze dal tuo profilo CivicoZero.`
    : 'Il link di disiscrizione non e valido o e scaduto. Accedi al tuo profilo per gestire le preferenze.';
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;background:#f5f5f5;margin:0;padding:32px;color:#111}
.box{max-width:480px;margin:64px auto;background:#fff;border-radius:8px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
h1{font-size:20px;margin:0 0 16px}
p{font-size:14px;line-height:1.5;margin:0;color:#333}
</style>
</head>
<body>
<div class="box">
<h1>${title}</h1>
<p>${message}</p>
</div>
</body>
</html>`;
}
