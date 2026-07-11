import { Controller, Body, Req } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, VerifyEmailDto, RequestEmailChangeDto, ConfirmEmailChangeDto } from '@civicozero/shared';
import { EmailAccountService } from './email-account.service';
import { AuthenticatedUser } from './types';

@Controller('auth')
export class AuthEmailController {
  constructor(private readonly emailAccount: EmailAccountService) {}

  @ControllerDefine({
    method: 'POST',
    path: 'verify-email',
    summary: 'verify email address with token',
    isPublic: true,
    request: VerifyEmailDto,
    errors: [400],
  })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<{ message: string }> {
    await this.emailAccount.verifyEmail(dto.token);
    return { message: 'Email verified' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'resend-verification',
    summary: 'resend email verification link to current user',
    allAuthenticated: true,
    errors: [400],
  })
  async resendVerification(@Req() req: Request): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.emailAccount.resendVerification(user.id);
    return { message: 'Verification email sent' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'request-email-change',
    summary: 'request a change of account email, sends confirm link to new address',
    allAuthenticated: true,
    request: RequestEmailChangeDto,
    errors: [400, 409],
  })
  async requestEmailChange(@Req() req: Request, @Body() dto: RequestEmailChangeDto): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    await this.emailAccount.requestEmailChange(user.id, dto.newEmail, dto.password);
    return { message: 'Confirmation link sent to new email' };
  }

  @ControllerDefine({
    method: 'POST',
    path: 'confirm-email-change',
    summary: 'confirm pending email change with token',
    isPublic: true,
    request: ConfirmEmailChangeDto,
    errors: [400],
  })
  async confirmEmailChange(@Body() dto: ConfirmEmailChangeDto): Promise<{ message: string }> {
    await this.emailAccount.confirmEmailChange(dto.token);
    return { message: 'Email changed' };
  }
}
