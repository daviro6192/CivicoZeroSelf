import { Controller, Body, Req, Res, Param } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { extractRequestMeta } from './request.utils';
import { sendTokenResponse, REFRESH_COOKIE_PATH } from './cookie.utils';
import {
  ControllerDefine,
  LoginDto,
  LoginConfirmDto,
  RegisterDto,
  AuthTokensDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ActivateDto,
  ActivationInfoDto,
  UpdateProfileDto,
  UpdatePasswordDto,
  UserProfileDto,
  TotpSetupDto,
  TotpVerifyDto,
  TotpDisableDto,
  LoginVerify2faDto,
  ToggleEmail2faDto,
} from '@civicozero/shared';
import { AuthService } from './auth.service';
import { TotpService } from './totp/totp.service';
import { TurnstileService } from '../contact/turnstile.service';
import { PasswordService } from './password.service';
import { AuthenticatedUser } from './types';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly totpService: TotpService,
    private readonly turnstile: TurnstileService,
    private readonly passwordService: PasswordService,
  ) {}

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'register',
    summary: 'register new studio admin',
    isPublic: true,
    request: RegisterDto,
    response: AuthTokensDto,
    errors: [400, 409],
  })
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    await this.turnstile.verify(dto.turnstileToken, ip);
    const tokens = await this.authService.register(dto, ip, userAgent);
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'login',
    summary: 'login with email and password',
    isPublic: true,
    request: LoginDto,
    response: AuthTokensDto,
    responseStatus: 200,
    errors: [401],
  })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.authService.login(dto.email, dto.password, ip, userAgent);
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'login/confirm',
    summary: 'confirm login when session limit reached',
    isPublic: true,
    request: LoginConfirmDto,
    response: AuthTokensDto,
    errors: [401],
  })
  async loginConfirm(@Body() dto: LoginConfirmDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.authService.loginConfirm({
      email: dto.email,
      password: dto.password,
      forceDisconnect: dto.forceDisconnect,
      ip,
      userAgent,
    });
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @SkipThrottle()
  @ControllerDefine({
    method: 'POST',
    path: 'refresh',
    summary: 'rotate refresh token',
    isPublic: true,
    responseStatus: 200,
    errors: [401],
  })
  async refresh(@Req() req: Request, @Res() res: Response): Promise<void> {
    const refreshToken = req.cookies.refreshToken as string;
    if (!refreshToken) {
      res.status(401).json({ statusCode: 401, message: 'Missing refresh token' });
      return;
    }
    const tokens = await this.authService.refresh(refreshToken);
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({ method: 'POST', path: 'logout', summary: 'invalidate current session', responseStatus: 200 })
  async logout(@Req() req: Request, @Res() res: Response): Promise<void> {
    const user = req.user as AuthenticatedUser;
    await this.authService.logout(user.sessionId);
    res.clearCookie('refreshToken', { path: REFRESH_COOKIE_PATH });
    res.clearCookie('hasSession', { path: '/' });
    res.json({ message: 'Logged out' });
  }

  @Throttle({ default: { ttl: 60000, limit: 10000 } })
  @ControllerDefine({
    method: 'POST',
    path: 'forgot-password',
    summary: 'request password reset email',
    isPublic: true,
    request: ForgotPasswordDto,
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: Request): Promise<{ message: string }> {
    await this.turnstile.verify(dto.turnstileToken, extractRequestMeta(req).ip);
    await this.authService.forgotPassword(dto.email);
    return { message: 'If the email exists, a reset link has been sent' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'reset-password',
    summary: 'reset password with token',
    isPublic: true,
    request: ResetPasswordDto,
    errors: [400],
  })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    await this.authService.resetPassword(dto.token, dto.password);
    return { message: 'Password reset successful' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'activate',
    summary: 'activate condomino account with invite token',
    isPublic: true,
    request: ActivateDto,
    response: AuthTokensDto,
    errors: [400],
  })
  async activate(@Body() dto: ActivateDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.authService.activate(dto.token, dto.password, {
      ip,
      userAgent,
      consent: { acceptPrivacyPolicy: dto.acceptPrivacyPolicy, acceptTerms: dto.acceptTerms },
    });
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'activation-info/:token',
    summary: 'lookup invitee identity for an activation token',
    isPublic: true,
    params: { token: { type: 'string', description: 'activation token from invite' } },
    response: ActivationInfoDto,
    errors: [400],
  })
  async activationInfo(@Param('token') token: string): Promise<ActivationInfoDto> {
    return this.authService.getActivationInfo(token);
  }

  @ControllerDefine({ method: 'GET', path: 'me', summary: 'get current user profile', response: UserProfileDto })
  async getProfile(@Req() req: Request): Promise<UserProfileDto> {
    const user = req.user as AuthenticatedUser;
    const profile = await this.authService.getProfile(user.id);
    profile.role = user.role;
    return profile as unknown as UserProfileDto;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'me',
    summary: 'update profile (name, phone)',
    request: UpdateProfileDto,
    response: UserProfileDto,
  })
  async updateProfile(@Req() req: Request, @Body() dto: UpdateProfileDto): Promise<UserProfileDto> {
    const user = req.user as AuthenticatedUser;
    return this.authService.updateProfile(user.id, dto) as unknown as Promise<UserProfileDto>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'me/password',
    summary: 'change password',
    request: UpdatePasswordDto,
    errors: [401],
  })
  async updatePassword(@Req() req: Request, @Body() dto: UpdatePasswordDto): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.authService.updatePassword(user.id, dto.currentPassword, dto.newPassword, user.sessionId);
    return { message: 'Password updated' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'me/totp/setup',
    summary: 'generate TOTP secret and QR code',
    request: TotpSetupDto,
    errors: [400, 401],
  })
  async setupTotp(
    @Req() req: Request,
    @Body() dto: TotpSetupDto,
  ): Promise<{ secret: string; qrCode: string; otpauthUrl: string }> {
    const user = req.user as AuthenticatedUser;
    await this.passwordService.verify(user.id, dto.currentPassword);
    return this.totpService.setupTotp(user.id);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'me/totp/verify',
    summary: 'verify and enable TOTP',
    request: TotpVerifyDto,
    errors: [400],
  })
  async verifyTotp(@Req() req: Request, @Body() dto: TotpVerifyDto): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.totpService.verifyTotpSetup(user.id, dto.code);
    return { message: 'TOTP enabled' };
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'me/totp',
    summary: 'disable TOTP',
    request: TotpDisableDto,
    errors: [400, 401],
  })
  async disableTotp(@Req() req: Request, @Body() dto: TotpDisableDto): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.passwordService.verify(user.id, dto.currentPassword);
    await this.totpService.disableTotp(user.id, dto.code);
    return { message: 'TOTP disabled' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'login/2fa',
    summary: 'verify 2FA code during login',
    isPublic: true,
    request: LoginVerify2faDto,
    errors: [401],
  })
  async verify2fa(@Body() dto: LoginVerify2faDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.totpService.verifyLoginTotp(dto.tempToken, dto.code, ip, userAgent);
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'login/email-2fa',
    summary: 'verify email 2FA code during login',
    isPublic: true,
    request: LoginVerify2faDto,
    errors: [401],
  })
  async verifyLoginEmail2fa(@Body() dto: LoginVerify2faDto, @Req() req: Request, @Res() res: Response): Promise<void> {
    const { ip, userAgent } = extractRequestMeta(req);
    const tokens = await this.totpService.verifyLoginEmail2fa(dto.tempToken, dto.code, ip, userAgent);
    sendTokenResponse(res, tokens as AuthTokensDto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'me/email-2fa',
    summary: 'toggle email-based 2FA',
    request: ToggleEmail2faDto,
    errors: [401],
  })
  async toggleEmail2fa(@Req() req: Request, @Body() dto: ToggleEmail2faDto): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.passwordService.verify(user.id, dto.currentPassword);
    await this.totpService.toggleEmail2fa(user.id, dto.enabled);
    return { message: dto.enabled ? 'Email 2FA enabled' : 'Email 2FA disabled' };
  }
}
