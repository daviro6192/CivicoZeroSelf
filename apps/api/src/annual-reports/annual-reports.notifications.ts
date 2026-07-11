import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderAnnualReportApproved } from '../email/templates/render';

function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT');
}

export interface NotifyAnnualReportApprovedArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  buildingId: string;
  year: number;
  approvedAt?: Date;
}

export async function notifyAnnualReportApproved(args: NotifyAnnualReportApprovedArgs): Promise<void> {
  const building = await args.prisma.client.building.findUnique({
    where: { id: args.buildingId },
    select: { name: true, studioId: true },
  });
  if (!building) {
    return;
  }
  const condomini = await args.prisma.client.condomino.findMany({
    where: { buildingId: args.buildingId, isActive: true },
    include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
  });
  const portalUrl = `${process.env.APP_URL ?? ''}/connect/documenti`;
  for (const c of condomini) {
    if (!c.user.email) {
      continue;
    }
    await args.transactionalEmail.send({
      to: c.user.email,
      userId: c.user.id,
      notificationType: 'document',
      studioId: building.studioId,
      subject: `Preventivo ${String(args.year)} approvato - ${building.name}`,
      templateSlug: 'annual_report_approved',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderAnnualReportApproved({
          condominoName: `${c.user.firstName} ${c.user.lastName}`,
          buildingName: building.name,
          year: String(args.year),
          approvedAt: fmtDate(args.approvedAt ?? new Date()),
          portalUrl,
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
