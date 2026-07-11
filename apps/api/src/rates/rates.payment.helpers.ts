import { computeFiscalYear } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { JournalService } from '../accounting/journal.service';
import { resolveAccountIds } from '../accounting/posting.helpers';
import { ACCOUNT_CODES } from '../accounting/chart-of-accounts';

interface RateForPayment {
  id: string;
  buildingId: string;
  year: number;
  quarter: string;
  unit: {
    unitCondomini: { condomino: { user: { firstName: string; lastName: string } } }[];
  };
}

export interface PaymentEntryArgs {
  rate: RateForPayment;
  amount: number;
  paidDate: Date;
}

export interface EmissionEntryArgs {
  buildingId: string;
  year: number;
  quarter: string;
  dueDate: Date;
  amount: number;
}

export interface InterestEntryArgs {
  buildingId: string;
  amount: number;
  date: Date;
}

function pickOwnerName(rate: RateForPayment): string {
  const first = rate.unit.unitCondomini[0]?.condomino.user;
  if (!first) {
    return '';
  }
  return `${first.firstName} ${first.lastName}`.trim();
}

function buildDescription(rate: RateForPayment): string {
  const ownerName = pickOwnerName(rate);
  const period = `${rate.quarter} ${String(rate.year)}`;
  return ownerName ? `Pagamento rata ${period} - ${ownerName}` : `Pagamento rata ${period}`;
}

async function fiscalYearStartMonth(prisma: PrismaService, buildingId: string): Promise<number> {
  const building = await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { fiscalYearStartMonth: true },
  });
  return building?.fiscalYearStartMonth ?? 1;
}

// Rate collection: bank in, receivable settled.
export async function postRatePaymentEntry(
  prisma: PrismaService,
  journal: JournalService,
  args: PaymentEntryArgs,
): Promise<void> {
  const accounts = await resolveAccountIds(prisma.client, args.rate.buildingId, [
    ACCOUNT_CODES.banca,
    ACCOUNT_CODES.creditiCondomini,
  ]);
  const startMonth = await fiscalYearStartMonth(prisma, args.rate.buildingId);
  await journal.postEntry(prisma.client, {
    buildingId: args.rate.buildingId,
    date: args.paidDate,
    description: buildDescription(args.rate),
    fiscalYear: computeFiscalYear(args.paidDate, startMonth),
    sourceType: 'rate',
    sourceId: args.rate.id,
    lines: [
      { accountId: accounts.get(ACCOUNT_CODES.banca) ?? '', debit: args.amount },
      { accountId: accounts.get(ACCOUNT_CODES.creditiCondomini) ?? '', credit: args.amount },
    ],
  });
}

// Rate emission: receivables against ordinary quote income (accrual).
export async function postRatesEmissionEntry(
  prisma: PrismaService,
  journal: JournalService,
  args: EmissionEntryArgs,
): Promise<void> {
  const accounts = await resolveAccountIds(prisma.client, args.buildingId, [
    ACCOUNT_CODES.creditiCondomini,
    ACCOUNT_CODES.quoteOrdinarie,
  ]);
  await journal.postEntry(prisma.client, {
    buildingId: args.buildingId,
    date: args.dueDate,
    description: `Emissione rate ${args.quarter} ${String(args.year)}`,
    fiscalYear: args.year,
    sourceType: 'rate',
    lines: [
      { accountId: accounts.get(ACCOUNT_CODES.creditiCondomini) ?? '', debit: args.amount },
      { accountId: accounts.get(ACCOUNT_CODES.quoteOrdinarie) ?? '', credit: args.amount },
    ],
  });
}

// Accrued late interest: receivables against interest income.
export async function postLateInterestEntry(
  prisma: PrismaService,
  journal: JournalService,
  args: InterestEntryArgs,
): Promise<void> {
  if (args.amount <= 0) {
    return;
  }
  const accounts = await resolveAccountIds(prisma.client, args.buildingId, [
    ACCOUNT_CODES.creditiCondomini,
    ACCOUNT_CODES.interessiMora,
  ]);
  const startMonth = await fiscalYearStartMonth(prisma, args.buildingId);
  await journal.postEntry(prisma.client, {
    buildingId: args.buildingId,
    date: args.date,
    description: 'Interessi di mora maturati',
    fiscalYear: computeFiscalYear(args.date, startMonth),
    sourceType: 'rate',
    lines: [
      { accountId: accounts.get(ACCOUNT_CODES.creditiCondomini) ?? '', debit: args.amount },
      { accountId: accounts.get(ACCOUNT_CODES.interessiMora) ?? '', credit: args.amount },
    ],
  });
}
