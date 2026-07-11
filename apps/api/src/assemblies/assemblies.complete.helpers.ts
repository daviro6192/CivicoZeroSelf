import { PrismaService } from '../prisma/prisma.service';

export async function approveAnnualReportIfExists(prisma: PrismaService, annualReportId: string): Promise<void> {
  const report = await prisma.client.annualReport.findUnique({
    where: { id: annualReportId },
  });
  if (report) {
    await prisma.client.annualReport.update({
      where: { id: annualReportId },
      data: { status: 'approved' },
    });
  }
}

export async function lockBalanceSheetsForBuilding(
  prisma: PrismaService,
  buildingId: string,
  userId: string,
): Promise<void> {
  await prisma.client.balanceSheet.updateMany({
    where: { buildingId, lockedAt: null },
    data: {
      lockedAt: new Date(),
      lockedById: userId,
      lockedReason: 'Approvato in assemblea',
    },
  });
}
