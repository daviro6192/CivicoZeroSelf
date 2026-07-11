import { Controller, Body, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { ControllerDefine, AuthTokensDto, UpgradeToAdminDto, SwitchRoleDto } from '@civicozero/shared';
import { AuthService } from './auth.service';
import { TurnstileService } from '../contact/turnstile.service';
import { AuthenticatedUser } from './types';
import { extractRequestMeta } from './request.utils';
import { sendTokenResponse } from './cookie.utils';

@Controller('auth')
export class AuthRoleController {
  constructor(
    private readonly authService: AuthService,
    private readonly turnstile: TurnstileService,
  ) {}

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'upgrade-to-admin',
    summary: 'add admin role to an existing account (e.g. condomino registering a studio)',
    isPublic: true,
    request: UpgradeToAdminDto,
    response: AuthTokensDto,
    errors: [401, 409],
  })
  async upgradeToAdmin(@Body() dto: UpgradeToAdminDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    await this.turnstile.verify(dto.turnstileToken, ip);
    const tokens = await this.authService.upgradeToAdmin({
      email: dto.email,
      password: dto.password,
      studioName: dto.studioName,
      firstName: dto.firstName,
      lastName: dto.lastName,
      ip,
      userAgent,
    });
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'switch-role',
    summary: 'switch active role context for multi-role users',
    request: SwitchRoleDto,
    response: AuthTokensDto,
    errors: [401],
  })
  async switchRole(@Body() dto: SwitchRoleDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const user = req.user as AuthenticatedUser;
    const tokens = await this.authService.switchRole({
      userId: user.id,
      targetRole: dto.role,
      ip,
      userAgent,
      currentSessionId: user.sessionId,
    });
    sendTokenResponse(res, tokens as AuthTokensDto);
  }
}
