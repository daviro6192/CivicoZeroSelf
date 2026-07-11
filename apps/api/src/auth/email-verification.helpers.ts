import { randomBytes } from 'crypto';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { sendEmailVerification, sendWelcomeEmail } from './auth-emails';

const VERIFY_TTL_HOURS = 24;
const VERIFY_TTL_MS = VERIFY_TTL_HOURS * 60 * 60 * 1000;

export function generateVerifyToken(): { token: string; expires: Date } {
  return { token: randomBytes(32).toString('hex'), expires: new Date(Date.now() + VERIFY_TTL_MS) };
}

export async function consumeVerifyToken(prisma: PrismaService, token: string): Promise<void> {
  const user = await prisma.client.user.findFirst({ where: { emailVerifyToken: token } });
  if (!user?.emailVerifyExpires || user.emailVerifyExpires < new Date()) {
    throw new BadRequestException('EMAIL_VERIFY_TOKEN_EXPIRED');
  }
  await prisma.client.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date(), emailVerifyToken: null, emailVerifyExpires: null },
  });
}

export async function sendRegistrationEmails(
  emailQueue: EmailQueueService,
  appUrl: string,
  user: { email: string; emailVerifyToken: string | null },
  studioName: string,
): Promise<void> {
  await sendWelcomeEmail(emailQueue, user.email, studioName, `${appUrl}/studio/dashboard`);
  if (user.emailVerifyToken) {
    const url = `${appUrl}/verifica-email?token=${user.emailVerifyToken}`;
    await sendEmailVerification(emailQueue, user.email, url, VERIFY_TTL_HOURS);
  }
}

export async function reissueVerifyEmail(
  prisma: PrismaService,
  emailQueue: EmailQueueService,
  appUrl: string,
  userId: string,
): Promise<void> {
  const user = await prisma.client.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new BadRequestException('USER_NOT_FOUND');
  }
  if (user.emailVerifiedAt) {
    throw new BadRequestException('EMAIL_ALREADY_VERIFIED');
  }
  const { token, expires } = generateVerifyToken();
  await prisma.client.user.update({
    where: { id: user.id },
    data: { emailVerifyToken: token, emailVerifyExpires: expires },
  });
  await sendEmailVerification(emailQueue, user.email, `${appUrl}/verifica-email?token=${token}`, VERIFY_TTL_HOURS);
}
