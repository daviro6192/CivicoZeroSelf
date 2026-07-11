import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { consumeVerifyToken, reissueVerifyEmail } from './email-verification.helpers';
import { confirmEmailChange, requestEmailChange } from './email-change.helpers';

@Injectable()
export class EmailAccountService {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    config: ConfigService,
  ) {
    this.appUrl = config.get<string>('APP_URL') ?? 'http://localhost:3001';
  }

  async verifyEmail(token: string): Promise<void> {
    await consumeVerifyToken(this.prisma, token);
  }

  async resendVerification(userId: string): Promise<void> {
    await reissueVerifyEmail(this.prisma, this.emailQueue, this.appUrl, userId);
  }

  async requestEmailChange(userId: string, newEmail: string, password: string): Promise<void> {
    await requestEmailChange({
      prisma: this.prisma,
      emailQueue: this.emailQueue,
      appUrl: this.appUrl,
      userId,
      newEmail,
      password,
    });
  }

  async confirmEmailChange(token: string): Promise<void> {
    await confirmEmailChange(this.prisma, token);
  }
}
