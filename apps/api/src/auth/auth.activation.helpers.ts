import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ActivationInfo {
  firstName: string;
  lastName: string;
  email: string;
  buildingName?: string;
}

export async function saveConsentRecords(
  prisma: PrismaService,
  userId: string,
  consent: { privacyPolicy: boolean; termsOfService: boolean; marketingEmail?: boolean },
): Promise<void> {
  const base = { userId, policyVersion: '1.0', ipAddress: '0.0.0.0', userAgent: 'api' };
  const records = [
    { ...base, consentType: 'privacy_policy', granted: consent.privacyPolicy },
    { ...base, consentType: 'terms_of_service', granted: consent.termsOfService },
    ...(consent.marketingEmail !== undefined
      ? [{ ...base, consentType: 'marketing_email', granted: consent.marketingEmail }]
      : []),
  ];
  await prisma.client.consentRecord.createMany({ data: records as never });
}

export async function loadActivationInfo(prisma: PrismaService, token: string): Promise<ActivationInfo> {
  const user = await prisma.client.user.findFirst({
    where: { activationToken: token },
    include: { condomini: { select: { buildingId: true }, orderBy: { createdAt: 'desc' } } },
  });
  if (!user) {
    throw new BadRequestException('ACTIVATION_TOKEN_INVALID');
  }
  let buildingName: string | undefined;
  const latestCondomino = user.condomini[0];
  if (latestCondomino?.buildingId) {
    const building = await prisma.client.building.findUnique({
      where: { id: latestCondomino.buildingId },
      select: { name: true },
    });
    buildingName = building?.name ?? undefined;
  }
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    buildingName,
  };
}
