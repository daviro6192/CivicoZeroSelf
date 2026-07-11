import { randomUUID as uuid, createHash } from 'crypto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderPasswordReset } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';
import { sendSecurityAlert } from './auth-emails';
import { SessionService } from './session.service';

const RESET_TTL_MS = 60 * 60 * 1000;

export async function startPasswordReset(
  prisma: PrismaService,
  emailQueue: EmailQueueService,
  appUrl: string,
  email: string,
): Promise<void> {
  const user = await prisma.client.user.findUnique({ where: { email } });
  if (!user) {
    return;
  }
  const token = uuid();
  const hashedToken = createHash('sha256').update(token).digest('hex');
  await prisma.client.user.update({
    where: { id: user.id },
    data: { resetToken: hashedToken, resetTokenExpiresAt: new Date(Date.now() + RESET_TTL_MS) },
  });
  const resetUrl = `${appUrl}/reset-password?token=${token}`;
  const studioInfo = await loadStudioFooterInfo(prisma, user.studioId);
  const html = await renderPasswordReset({ resetUrl, studioInfo });
  await emailQueue.enqueue({
    to: user.email,
    subject: 'Reimposta la tua password',
    html,
    templateSlug: 'password_reset',
  });
}

export interface ChangePasswordArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  sessionService: SessionService;
  userId: string;
  currentPassword: string;
  newPassword: string;
  currentSessionId: string;
}

export async function changePassword(args: ChangePasswordArgs): Promise<void> {
  const { prisma, emailQueue, sessionService, userId, currentPassword, newPassword, currentSessionId } = args;
  const user = await prisma.client.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedException('INVALID_CREDENTIALS');
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.client.user.update({ where: { id: userId }, data: { passwordHash } });
  await sessionService.destroyAllSessions(user.id, currentSessionId);
  await sendSecurityAlert(emailQueue, user.email, 'Password modificata');
}

export async function completePasswordReset(
  prisma: PrismaService,
  sessionService: SessionService,
  token: string,
  newPassword: string,
): Promise<void> {
  const hashedToken = createHash('sha256').update(token).digest('hex');
  const user = await prisma.client.user.findFirst({ where: { resetToken: hashedToken } });
  if (!user) {
    throw new BadRequestException('RESET_TOKEN_INVALID');
  }
  if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw new BadRequestException('RESET_TOKEN_EXPIRED');
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.client.user.update({
    where: { id: user.id },
    data: { passwordHash, resetToken: null, resetTokenExpiresAt: null },
  });
  await sessionService.destroyAllSessions(user.id);
}
