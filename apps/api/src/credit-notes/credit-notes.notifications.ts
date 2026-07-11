import { NON_TENANT_TITOLI } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderCreditNoteEmitted } from '../email/templates/render';

function fmtCurrency(amount: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT');
}

export interface NotifyCreditNoteEmittedArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  unitId: string;
  buildingId: string;
  amount: number;
  description?: string;
  emittedAt?: Date;
}

export async function notifyCreditNoteEmitted(args: NotifyCreditNoteEmittedArgs): Promise<void> {
  const building = await args.prisma.client.building.findUnique({
    where: { id: args.buildingId },
    select: { name: true, studioId: true },
  });
  if (!building) {
    return;
  }
  const assignments = await args.prisma.client.unitCondomino.findMany({
    where: { unitId: args.unitId, titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
    include: {
      condomino: { include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } } },
    },
  });
  for (const a of assignments) {
    if (!a.condomino.user.email) {
      continue;
    }
    await args.transactionalEmail.send({
      to: a.condomino.user.email,
      userId: a.condomino.user.id,
      notificationType: 'payment',
      studioId: building.studioId,
      subject: `Nota di credito - ${building.name}`,
      templateSlug: 'credit_note_emitted',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderCreditNoteEmitted({
          condominoName: `${a.condomino.user.firstName} ${a.condomino.user.lastName}`,
          buildingName: building.name,
          amountLabel: fmtCurrency(args.amount),
          reason: args.description,
          emissionDate: fmtDate(args.emittedAt ?? new Date()),
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
