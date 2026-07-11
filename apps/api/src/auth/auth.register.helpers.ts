import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { generateVerifyToken, sendRegistrationEmails } from './email-verification.helpers';
import { resolveRoles } from './auth.role.helpers';
import { RegisterInput } from './types';

interface RegisteredResult {
  userId: string;
  email: string;
  studioId: string;
}

function buildConsentRecords(
  userId: string,
  ip: string,
  userAgent: string,
  input: RegisterInput,
): Prisma.ConsentRecordCreateManyInput[] {
  const consentBase = { userId, policyVersion: '1.0', ipAddress: ip, userAgent };
  const records: Prisma.ConsentRecordCreateManyInput[] = [
    { ...consentBase, consentType: 'privacy_policy', granted: input.acceptPrivacyPolicy ?? false },
    { ...consentBase, consentType: 'terms_of_service', granted: input.acceptTerms ?? false },
  ];
  if (input.acceptMarketing !== undefined) {
    records.push({ ...consentBase, consentType: 'marketing_email', granted: input.acceptMarketing });
  }
  return records;
}

export interface RegisterContext {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  appUrl: string;
}

export async function performRegister(
  ctx: RegisterContext,
  input: RegisterInput,
  meta: { ip: string; userAgent: string },
): Promise<RegisteredResult> {
  const { prisma, emailQueue, appUrl } = ctx;
  const { ip, userAgent } = meta;
  const passwordHash = await bcrypt.hash(input.password, 12);
  try {
    const result = await prisma.client.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email: input.email } });
      if (existing) {
        if (resolveRoles(existing).includes('admin')) {
          throw new ConflictException('DUPLICATE_ENTRY');
        }
        throw new ConflictException('EMAIL_ALREADY_REGISTERED_OTHER_ROLE');
      }
      const defaultPlan = await tx.plan.findFirst({ where: { isDefault: true } });
      if (!defaultPlan) {
        throw new Error('No default plan configured');
      }
      const studio = await tx.studio.create({
        data: { name: input.studioName, planId: defaultPlan.id },
      });
      const verify = generateVerifyToken();
      const user = await tx.user.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          passwordHash,
          phone: input.phone,
          role: 'admin',
          roles: ['admin'],
          studioId: studio.id,
          isActive: true,
          onboardingCompleted: false,
          emailVerifyToken: verify.token,
          emailVerifyExpires: verify.expires,
        },
      });
      await tx.consentRecord.createMany({ data: buildConsentRecords(user.id, ip, userAgent, input) });
      return { user, studio };
    });
    await sendRegistrationEmails(emailQueue, appUrl, result.user, result.studio.name);
    return { userId: result.user.id, email: result.user.email, studioId: result.studio.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('DUPLICATE_ENTRY');
    }
    throw error;
  }
}
