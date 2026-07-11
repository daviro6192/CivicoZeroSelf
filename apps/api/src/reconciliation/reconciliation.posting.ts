import { BadRequestException } from '@nestjs/common';
import { computeFiscalYear, ConfirmMatchLineDto } from '@civicozero/shared';
import { TxClient } from '../prisma/prisma.service';
import { JournalService, PostLineInput } from '../accounting/journal.service';
import { ensureDefaultChart } from '../accounting/posting.helpers';
import { ACCOUNT_CODES } from '../accounting/chart-of-accounts';

export interface MovementForPosting {
  id: string;
  buildingId: string;
  sign: 'entrata' | 'uscita';
  date: Date;
  amount: number;
  description: string;
}

export interface WithholdingEffect {
  invoiceId: string;
  supplierId: string | null;
  amount: number;
  ritenutaType: number;
}

// Accounting effect of one confirmed match line, gathered while lines are applied.
export interface AppliedLineEffect {
  line: ConfirmMatchLineDto;
  expenseAccountCode?: string;
  withholding?: WithholdingEffect;
}

export interface InvoiceLineEffect {
  expenseAccountCode?: string;
  withholding?: WithholdingEffect;
}

export interface InvoiceForEffect {
  supplierId: string | null;
  ritenutaType: number | null;
  supplier: { defaultExpenseAccountCode: string | null; ritenutaType: number } | null;
}

export function invoiceLineEffect(
  invoiceId: string,
  invoice: InvoiceForEffect,
  ritenuta: number,
  completed: boolean,
): InvoiceLineEffect {
  const expenseAccountCode = invoice.supplier?.defaultExpenseAccountCode ?? undefined;
  if (!completed || ritenuta <= 0) {
    return { expenseAccountCode };
  }
  return {
    expenseAccountCode,
    withholding: {
      invoiceId,
      supplierId: invoice.supplierId,
      amount: ritenuta,
      ritenutaType: invoice.ritenutaType ?? invoice.supplier?.ritenutaType ?? 0,
    },
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// Explicit account codes (quick entries) must exist; supplier default expense
// codes are soft and fall back to "altri costi" when missing from the chart.
async function resolveAccounts(
  tx: TxClient,
  movement: MovementForPosting,
  effects: AppliedLineEffect[],
): Promise<Map<string, string>> {
  const hard = new Set<string>([ACCOUNT_CODES.banca, ACCOUNT_CODES.altriCosti]);
  const soft = new Set<string>();
  for (const effect of effects) {
    if (effect.line.accountCode) {
      hard.add(effect.line.accountCode);
    }
    if (effect.line.rateId) {
      hard.add(ACCOUNT_CODES.creditiCondomini);
    }
    if (effect.withholding) {
      hard.add(ACCOUNT_CODES.debitiErario);
    }
    if (effect.expenseAccountCode) {
      soft.add(effect.expenseAccountCode);
    }
  }
  await ensureDefaultChart(tx, movement.buildingId);
  const accounts = await tx.account.findMany({
    where: { buildingId: movement.buildingId, code: { in: [...hard, ...soft] }, isActive: true },
    select: { id: true, code: true },
  });
  const byCode = new Map(accounts.map((account) => [account.code, account.id]));
  if ([...hard].some((code) => !byCode.has(code))) {
    throw new BadRequestException('ACCOUNT_CODE_MISSING');
  }
  return byCode;
}

function expenseAccountId(byCode: Map<string, string>, code: string | undefined): string {
  return (code ? byCode.get(code) : undefined) ?? byCode.get(ACCOUNT_CODES.altriCosti) ?? '';
}

// Uscita: expense (or quick account) in dare for the full invoice cost, banca in
// avere for the paid netto, erario in avere for the withheld ritenuta.
function uscitaLines(
  movement: MovementForPosting,
  effects: AppliedLineEffect[],
  byCode: Map<string, string>,
): PostLineInput[] {
  const lines: PostLineInput[] = [];
  for (const effect of effects) {
    if (effect.line.accountCode) {
      lines.push({ accountId: byCode.get(effect.line.accountCode) ?? '', debit: effect.line.amount });
      continue;
    }
    const withholding = effect.withholding?.amount ?? 0;
    lines.push({
      accountId: expenseAccountId(byCode, effect.expenseAccountCode),
      debit: round2(effect.line.amount + withholding),
    });
    if (withholding > 0) {
      lines.push({ accountId: byCode.get(ACCOUNT_CODES.debitiErario) ?? '', credit: withholding });
    }
  }
  lines.push({ accountId: byCode.get(ACCOUNT_CODES.banca) ?? '', credit: movement.amount });
  return lines;
}

// Entrata: banca in dare, crediti v/condomini (or quick account) in avere.
function entrataLines(
  movement: MovementForPosting,
  effects: AppliedLineEffect[],
  byCode: Map<string, string>,
): PostLineInput[] {
  const lines: PostLineInput[] = [{ accountId: byCode.get(ACCOUNT_CODES.banca) ?? '', debit: movement.amount }];
  for (const effect of effects) {
    const accountId = effect.line.accountCode
      ? (byCode.get(effect.line.accountCode) ?? '')
      : (byCode.get(ACCOUNT_CODES.creditiCondomini) ?? '');
    lines.push({ accountId, credit: effect.line.amount });
  }
  return lines;
}

async function createWithholdingDebts(
  tx: TxClient,
  movement: MovementForPosting,
  effects: AppliedLineEffect[],
  fiscalYear: number,
): Promise<void> {
  const debts = effects.map((effect) => effect.withholding).filter((debt): debt is WithholdingEffect => Boolean(debt));
  if (debts.length === 0) {
    return;
  }
  await tx.withholdingDebt.createMany({
    data: debts.map((debt) => ({
      buildingId: movement.buildingId,
      invoiceId: debt.invoiceId,
      supplierId: debt.supplierId,
      amount: debt.amount,
      ritenutaType: debt.ritenutaType,
      paymentDate: movement.date,
      fiscalYear,
    })),
  });
}

// Posts the immutable journal entry of a confirmed reconciliation and records
// the withholding debts of invoices settled with a ritenuta.
export async function applyReconciliationAccounting(
  tx: TxClient,
  journal: JournalService,
  movement: MovementForPosting,
  effects: AppliedLineEffect[],
): Promise<void> {
  const byCode = await resolveAccounts(tx, movement, effects);
  const building = await tx.building.findUnique({
    where: { id: movement.buildingId },
    select: { fiscalYearStartMonth: true },
  });
  const fiscalYear = computeFiscalYear(movement.date, building?.fiscalYearStartMonth ?? 1);
  const lines =
    movement.sign === 'uscita' ? uscitaLines(movement, effects, byCode) : entrataLines(movement, effects, byCode);
  await journal.postEntry(tx, {
    buildingId: movement.buildingId,
    date: movement.date,
    description: `Riconciliazione: ${movement.description}`,
    fiscalYear,
    sourceType: 'reconciliation',
    sourceId: movement.id,
    lockedAt: new Date(),
    lines,
  });
  await createWithholdingDebts(tx, movement, effects, fiscalYear);
}
