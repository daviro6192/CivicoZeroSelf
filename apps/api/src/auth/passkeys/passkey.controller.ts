import { Controller, Body, Req, Res, Param } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { extractRequestMeta } from '../request.utils';
import { sendTokenResponse } from '../cookie.utils';
import {
  ControllerDefine,
  AuthTokensDto,
  PasskeyLoginOptionsDto,
  PasskeyLoginVerifyDto,
  PasskeyVerifyRegistrationDto,
  PasskeyDeleteDto,
} from '@civicozero/shared';
import { PasskeyService } from './passkey.service';
import { PasswordService } from '../password.service';
import { AuthenticatedUser } from '../types';

@Controller('auth')
export class PasskeyController {
  constructor(
    private readonly passkeyService: PasskeyService,
    private readonly passwordService: PasswordService,
  ) {}

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'login/passkey/options',
    summary: 'generate passkey authentication options',
    isPublic: true,
    request: PasskeyLoginOptionsDto,
    errors: [400, 401],
  })
  async passkeyLoginOptions(@Body() dto: PasskeyLoginOptionsDto): Promise<Record<string, unknown>> {
    return this.passkeyService.generateLoginOptions(dto.email);
  }

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'login/passkey/verify',
    summary: 'verify passkey authentication response',
    isPublic: true,
    request: PasskeyLoginVerifyDto,
    response: AuthTokensDto,
    errors: [400, 401],
  })
  async passkeyLoginVerify(
    @Body() dto: PasskeyLoginVerifyDto,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.passkeyService.verifyLogin(
      { response: dto.response as never, userId: dto.userId },
      ip,
      userAgent,
    );
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({ method: 'GET', path: 'me/passkeys', summary: 'list user passkeys' })
  async listPasskeys(@Req() req: Request): Promise<Record<string, unknown>[]> {
    const user = req.user as AuthenticatedUser;
    return this.passkeyService.listPasskeys(user.id) as unknown as Promise<Record<string, unknown>[]>;
  }

  @ControllerDefine({ method: 'POST', path: 'me/passkeys/register', summary: 'generate passkey registration options' })
  async registerPasskey(@Req() req: Request): Promise<Record<string, unknown>> {
    const user = req.user as AuthenticatedUser;
    return this.passkeyService.generateRegistration(user.id, user.email);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'me/passkeys/verify',
    summary: 'verify and save passkey',
    request: PasskeyVerifyRegistrationDto,
    errors: [400],
  })
  async verifyPasskey(
    @Req() req: Request,
    @Body() dto: PasskeyVerifyRegistrationDto,
  ): Promise<Record<string, unknown>> {
    const user = req.user as AuthenticatedUser;
    return this.passkeyService.verifyRegistration(user.id, dto.response as never, dto.name) as unknown as Promise<
      Record<string, unknown>
    >;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'me/passkeys/:passkeyId',
    summary: 'delete a passkey',
    params: { passkeyId: { type: 'uuid', description: 'passkey to delete' } },
    request: PasskeyDeleteDto,
    errors: [401, 404],
  })
  async deletePasskey(
    @Req() req: Request,
    @Param('passkeyId') passkeyId: string,
    @Body() dto: PasskeyDeleteDto,
  ): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.passwordService.verify(user.id, dto.currentPassword);
    await this.passkeyService.deletePasskey(user.id, passkeyId);
    return { message: 'Passkey deleted' };
  }
}
