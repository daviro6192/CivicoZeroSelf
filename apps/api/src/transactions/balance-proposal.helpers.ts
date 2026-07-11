import type { BalanceSheetLineProposalDto } from '@civicozero/shared';
import type { PrismaService } from '../prisma/prisma.service';

interface TransactionInput {
  buildingId: string;
  date: Date;
  category: string;
  amount: number;
  supplierId?: string | null;
  type: 'entrata' | 'uscita';
}

interface ConsuntivoLineRecord {
  category: string;
  amount: { toNumber?: () => number } | number | string;
  supplierId: string | null;
  supplier: { id: string; company: string } | null;
}

interface ConsuntivoRecord {
  id: string;
  lockedAt: Date | null;
  lines: ConsuntivoLineRecord[];
}

function toNumber(v: ConsuntivoLineRecord['amount']): number {
  if (typeof v === 'number') {
    return v;
  }
  if (typeof v === 'string') {
    return Number(v);
  }
  return v.toNumber ? v.toNumber() : Number(v);
}

function findExistingAmount(
  consuntivo: ConsuntivoRecord | null,
  category: string,
  supplierId?: string | null,
): {
  existingAmount?: number;
  supplierName?: string;
} {
  if (!consuntivo) {
    return {};
  }
  const target = category.toLowerCase().trim();
  const match = consuntivo.lines.find(
    (l) => l.category.toLowerCase().trim() === target && (l.supplierId ?? null) === (supplierId ?? null),
  );
  if (!match) {
    return {};
  }
  return {
    existingAmount: toNumber(match.amount),
    supplierName: match.supplier?.company,
  };
}

async function loadConsuntivo(
  prisma: PrismaService,
  buildingId: string,
  year: number,
): Promise<ConsuntivoRecord | null> {
  return (await prisma.client.balanceSheet.findUnique({
    where: { buildingId_year_type: { buildingId, year, type: 'consuntivo' } },
    include: { lines: { include: { supplier: { select: { id: true, company: true } } } } },
  })) as ConsuntivoRecord | null;
}

async function loadSupplierName(
  prisma: PrismaService,
  supplierId: string | undefined | null,
): Promise<string | undefined> {
  if (!supplierId) {
    return undefined;
  }
  const supplier = await prisma.client.supplier.findUnique({
    where: { id: supplierId },
    select: { company: true },
  });
  return supplier?.company ?? undefined;
}

export async function computeBalanceProposal(
  prisma: PrismaService,
  tx: TransactionInput,
): Promise<BalanceSheetLineProposalDto | undefined> {
  if (tx.type !== 'uscita') {
    return undefined;
  }
  if (!tx.category || !tx.category.trim()) {
    return undefined;
  }
  const year = tx.date.getFullYear();
  const consuntivo = await loadConsuntivo(prisma, tx.buildingId, year);
  if (consuntivo?.lockedAt) {
    return undefined;
  }
  const existing = findExistingAmount(consuntivo, tx.category, tx.supplierId);
  const supplierName = existing.supplierName ?? (await loadSupplierName(prisma, tx.supplierId));
  return {
    category: tx.category,
    amount: tx.amount,
    year,
    buildingId: tx.buildingId,
    supplierId: tx.supplierId ?? undefined,
    supplierName,
    existingAmount: existing.existingAmount,
  };
}

interface AggregatedKey {
  category: string;
  supplierId: string | null;
  year: number;
}

function keyOf(k: AggregatedKey): string {
  return `${String(k.year)}|${k.category.toLowerCase().trim()}|${k.supplierId ?? ''}`;
}

function aggregateInputs(items: TransactionInput[]): Map<string, { key: AggregatedKey; total: number }> {
  const byKey = new Map<string, { key: AggregatedKey; total: number }>();
  for (const it of items) {
    if (it.type !== 'uscita' || !it.category || !it.category.trim()) {
      continue;
    }
    const k: AggregatedKey = { category: it.category, supplierId: it.supplierId ?? null, year: it.date.getFullYear() };
    const id = keyOf(k);
    const cur = byKey.get(id);
    byKey.set(id, { key: k, total: (cur?.total ?? 0) + it.amount });
  }
  return byKey;
}

async function loadConsuntiviForYears(
  prisma: PrismaService,
  buildingId: string,
  years: Set<number>,
): Promise<Map<number, ConsuntivoRecord | null>> {
  const out = new Map<number, ConsuntivoRecord | null>();
  for (const year of years) {
    out.set(year, await loadConsuntivo(prisma, buildingId, year));
  }
  return out;
}

export async function computeBulkBalanceProposals(
  prisma: PrismaService,
  buildingId: string,
  items: TransactionInput[],
): Promise<BalanceSheetLineProposalDto[]> {
  const byKey = aggregateInputs(items);
  if (byKey.size === 0) {
    return [];
  }
  const years = new Set<number>(Array.from(byKey.values()).map(({ key }) => key.year));
  const consuntiviByYear = await loadConsuntiviForYears(prisma, buildingId, years);

  const proposals: BalanceSheetLineProposalDto[] = [];
  for (const { key, total } of byKey.values()) {
    const consuntivo = consuntiviByYear.get(key.year) ?? null;
    if (consuntivo?.lockedAt) {
      continue;
    }
    const existing = findExistingAmount(consuntivo, key.category, key.supplierId);
    const supplierName = existing.supplierName ?? (await loadSupplierName(prisma, key.supplierId));
    proposals.push({
      category: key.category,
      amount: Math.round(total * 100) / 100,
      year: key.year,
      buildingId,
      supplierId: key.supplierId ?? undefined,
      supplierName,
      existingAmount: existing.existingAmount,
    });
  }
  return proposals;
}
