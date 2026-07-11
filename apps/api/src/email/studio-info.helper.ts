import { PrismaService } from '../prisma/prisma.service';
import { StudioFooterInfo } from './templates/studio-footer';

export async function loadStudioFooterInfo(
  prisma: PrismaService,
  studioId: string | null | undefined,
): Promise<StudioFooterInfo | undefined> {
  if (!studioId) {
    return undefined;
  }
  const studio = await prisma.client.studio.findUnique({
    where: { id: studioId },
    select: {
      name: true,
      piva: true,
      codiceFiscale: true,
      address: true,
      city: true,
      email: true,
      phone: true,
      pec: true,
    },
  });
  if (!studio) {
    return undefined;
  }
  return studio;
}
