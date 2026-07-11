import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderBalanceSheetPublished } from '../email/templates/render';

export interface NotifyBalanceSheetPublishedArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  buildingId: string;
  year: number;
  type: 'preventivo' | 'consuntivo';
}

export async function notifyBalanceSheetPublished(args: NotifyBalanceSheetPublishedArgs): Promise<void> {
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
      subject: `${args.type === 'consuntivo' ? 'Bilancio consuntivo' : 'Preventivo'} ${String(args.year)} - ${building.name}`,
      templateSlug: 'balance_sheet_published',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderBalanceSheetPublished({
          condominoName: `${c.user.firstName} ${c.user.lastName}`,
          buildingName: building.name,
          year: String(args.year),
          type: args.type,
          portalUrl,
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
