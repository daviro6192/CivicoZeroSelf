import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderUnitTransferNotification } from '../email/templates/render';

export interface SendUnitTransferNotificationsArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  oldCondominoId: string;
  newCondominoId: string;
  unit: { buildingId: string; number: string };
  transferDate: Date;
  ratesMoved: number;
}

export async function sendUnitTransferNotifications(args: SendUnitTransferNotificationsArgs): Promise<void> {
  const [oldOwner, newOwner, building] = await Promise.all([
    args.prisma.client.condomino.findUnique({
      where: { id: args.oldCondominoId },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    }),
    args.prisma.client.condomino.findUnique({
      where: { id: args.newCondominoId },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    }),
    args.prisma.client.building.findUnique({
      where: { id: args.unit.buildingId },
      select: { name: true, studioId: true },
    }),
  ]);

  if (!oldOwner || !newOwner || !building) {
    return;
  }

  const oldName = `${oldOwner.user.firstName} ${oldOwner.user.lastName}`.trim();
  const newName = `${newOwner.user.firstName} ${newOwner.user.lastName}`.trim();
  const transferDateLabel = args.transferDate.toLocaleDateString('it-IT');

  await args.transactionalEmail.send({
    to: oldOwner.user.email,
    userId: oldOwner.user.id,
    notificationType: 'document',
    studioId: building.studioId,
    subject: `Cessione unita ${args.unit.number} - ${building.name}`,
    templateSlug: 'unit_transfer',
    render: ({ studioInfo, unsubscribeUrl }) =>
      renderUnitTransferNotification({
        recipientRole: 'seller',
        recipientName: oldName,
        buildingName: building.name,
        unitNumber: args.unit.number,
        transferDate: transferDateLabel,
        otherPartyName: newName,
        ratesMoved: args.ratesMoved,
        unsubscribeUrl,
        studioInfo,
      }),
  });

  await args.transactionalEmail.send({
    to: newOwner.user.email,
    userId: newOwner.user.id,
    notificationType: 'document',
    studioId: building.studioId,
    subject: `Benvenuto in ${building.name} - unita ${args.unit.number}`,
    templateSlug: 'unit_transfer',
    render: ({ studioInfo, unsubscribeUrl }) =>
      renderUnitTransferNotification({
        recipientRole: 'buyer',
        recipientName: newName,
        buildingName: building.name,
        unitNumber: args.unit.number,
        transferDate: transferDateLabel,
        otherPartyName: oldName,
        ratesMoved: args.ratesMoved,
        unsubscribeUrl,
        studioInfo,
      }),
  });
}
