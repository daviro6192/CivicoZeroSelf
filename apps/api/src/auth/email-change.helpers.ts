import { randomBytes } from 'crypto';
import { BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { sendEmailChange } from './auth-emails';

const CHANGE_TTL_HOURS = 6;
const CHANGE_TTL_MS = CHANGE_TTL_HOURS * 60 * 60 * 1000;

export interface RequestEmailChangeArgs {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  appUrl: string;
  userId: string;
  newEmail: string;
  password: string;
}

export async function requestEmailChange(args: RequestEmailChangeArgs): Promise<void> {
  const { prisma, emailQueue, appUrl, userId, newEmail, password } = args;
  const user = await prisma.client.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new BadRequestException('USER_NOT_FOUND');
  }
  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) {
    throw new BadRequestException('INVALID_PASSWORD');
  }
  if (newEmail === user.email) {
    throw new BadRequestException('SAME_EMAIL');
  }
  const taken = await prisma.client.user.findFirst({
    where: { OR: [{ email: newEmail }, { pendingEmail: newEmail }], NOT: { id: userId } },
  });
  if (taken) {
    throw new ConflictException('EMAIL_TAKEN');
  }
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + CHANGE_TTL_MS);
  await prisma.client.user.update({
    where: { id: userId },
    data: { pendingEmail: newEmail, pendingEmailToken: token, pendingEmailExpires: expires },
  });
  const url = `${appUrl}/conferma-email-cambio?token=${token}`;
  await sendEmailChange({ emailQueue, to: newEmail, confirmUrl: url, newEmail, expiresInHours: CHANGE_TTL_HOURS });
}

export async function confirmEmailChange(prisma: PrismaService, token: string): Promise<void> {
  const user = await prisma.client.user.findFirst({ where: { pendingEmailToken: token } });
  if (!user?.pendingEmailExpires || user.pendingEmailExpires < new Date() || !user.pendingEmail) {
    throw new BadRequestException('EMAIL_CHANGE_TOKEN_EXPIRED');
  }
  await prisma.client.user.update({
    where: { id: user.id },
    data: {
      email: user.pendingEmail,
      emailVerifiedAt: new Date(),
      pendingEmail: null,
      pendingEmailToken: null,
      pendingEmailExpires: null,
    },
  });
}
