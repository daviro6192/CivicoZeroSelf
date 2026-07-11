import { RateResponseDto, NON_TENANT_TITOLI } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderRateGenerated, renderRatePaid, renderRateDueSoon } from '../email/templates/render';

function fmtCurrency(amount: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('it-IT');
}

const NON_TENANT_SET = new Set<string>(NON_TENANT_TITOLI as unknown as string[]);

async function findRecipientCondominiForUnit(
  prisma: PrismaService,
  unitId: string,
): Promise<{ id: string; email: string; firstName: string; lastName: string }[]> {
  const assignments = await prisma.client.unitCondomino.findMany({
    where: { unitId },
    include: {
      condomino: { include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } } },
    },
  });
  const recipients: { id: string; email: string; firstName: string; lastName: string }[] = [];
  for (const a of assignments) {
    if (!NON_TENANT_SET.has(a.titolo as unknown as string)) {
      continue;
    }
    if (!a.condomino.user.email) {
      continue;
    }
    recipients.push({
      id: a.condomino.user.id,
      email: a.condomino.user.email,
      firstName: a.condomino.user.firstName,
      lastName: a.condomino.user.lastName,
    });
  }
  return recipients;
}

export async function notifyRatesGenerated(
  prisma: PrismaService,
  transactionalEmail: TransactionalEmailService,
  buildingId: string,
  created: RateResponseDto[],
): Promise<void> {
  const building = await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { name: true, studioId: true },
  });
  if (!building) {
    return;
  }
  const portalBase = `${process.env.APP_URL ?? ''}/connect/finanze`;
  for (const rate of created) {
    const recipients = await findRecipientCondominiForUnit(prisma, rate.unitId);
    for (const r of recipients) {
      await transactionalEmail.send({
        to: r.email,
        userId: r.id,
        notificationType: 'rate',
        studioId: building.studioId,
        subject: `Nuova rata condominiale - ${building.name}`,
        templateSlug: 'rate_generated',
        render: ({ studioInfo, unsubscribeUrl }) =>
          renderRateGenerated({
            condominoName: `${r.firstName} ${r.lastName}`,
            buildingName: building.name,
            amountLabel: fmtCurrency(rate.amount),
            dueDate: fmtDate(new Date(rate.dueDate)),
            portalUrl: portalBase,
            unsubscribeUrl,
            studioInfo,
          }),
      });
    }
  }
}

export interface NotifyRatePaidArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  unitId: string;
  buildingId: string;
  amount: number;
  paidDate: Date;
}

export interface NotifyRateDueSoonArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  rateId: string;
  daysToDue: number;
}

export async function notifyRateDueSoon(args: NotifyRateDueSoonArgs): Promise<string | null> {
  const rate = await args.prisma.client.rate.findUnique({
    where: { id: args.rateId },
    include: {
      unit: true,
      building: { select: { name: true, studioId: true } },
    },
  });
  if (!rate) {
    return null;
  }
  const remaining = Number(rate.amount) + Number(rate.lateInterestAmount) - Number(rate.paidAmount);
  if (remaining <= 0) {
    return null;
  }
  const recipients = await findRecipientCondominiForUnit(args.prisma, rate.unitId);
  if (recipients.length === 0) {
    return null;
  }
  const portalUrl = `${process.env.APP_URL ?? ''}/connect/finanze`;
  let lastJobId: string | null = null;
  for (const r of recipients) {
    const jobId = await args.transactionalEmail.send({
      to: r.email,
      userId: r.id,
      notificationType: 'rate',
      studioId: rate.building.studioId,
      subject: `Rata in scadenza tra ${String(args.daysToDue)} giorni - ${rate.building.name}`,
      templateSlug: 'rate_due_soon',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderRateDueSoon({
          condominoName: `${r.firstName} ${r.lastName}`,
          buildingName: rate.building.name,
          amountLabel: fmtCurrency(remaining),
          dueDate: fmtDate(rate.dueDate),
          daysToDue: args.daysToDue,
          portalUrl,
          unsubscribeUrl,
          studioInfo,
        }),
    });
    if (jobId) {
      lastJobId = jobId;
    }
  }
  return lastJobId;
}

export async function notifyRatePaid(args: NotifyRatePaidArgs): Promise<void> {
  const building = await args.prisma.client.building.findUnique({
    where: { id: args.buildingId },
    select: { name: true, studioId: true },
  });
  if (!building) {
    return;
  }
  const recipients = await findRecipientCondominiForUnit(args.prisma, args.unitId);
  for (const r of recipients) {
    await args.transactionalEmail.send({
      to: r.email,
      userId: r.id,
      notificationType: 'payment',
      studioId: building.studioId,
      subject: `Ricevuta pagamento rata - ${building.name}`,
      templateSlug: 'rate_paid',
      render: ({ studioInfo, unsubscribeUrl }) =>
        renderRatePaid({
          condominoName: `${r.firstName} ${r.lastName}`,
          buildingName: building.name,
          amountLabel: fmtCurrency(args.amount),
          paidAt: fmtDate(args.paidDate),
          unsubscribeUrl,
          studioInfo,
        }),
    });
  }
}
