import {
  BulkCreateTransactionItemDto,
  BulkCreateTransactionErrorDto,
  BulkCreateTransactionsResponseDto,
  computeFiscalYear,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface DupKey {
  date: string;
  amount: number;
  description: string;
}

function dupKeyStr(k: DupKey): string {
  return `${k.date}|${String(k.amount)}|${k.description.toLowerCase()}`;
}

function validateItem(item: BulkCreateTransactionItemDto): string[] {
  const errors: string[] = [];
  if (!DATE_REGEX.test(item.date)) {
    errors.push('Data non valida (YYYY-MM-DD)');
  }
  if (!item.description || item.description.length < 2) {
    errors.push('Descrizione mancante');
  }
  if (item.amount < 0.01) {
    errors.push('Importo non valido');
  }
  if (!['entrata', 'uscita'].includes(item.type)) {
    errors.push('Tipo non valido');
  }
  return errors;
}

export function validateBulkItems(
  items: BulkCreateTransactionItemDto[],
  existingKeys: Set<string>,
): { valid: BulkCreateTransactionItemDto[]; skipped: number; errors: BulkCreateTransactionErrorDto[] } {
  const errors: BulkCreateTransactionErrorDto[] = [];
  const valid: BulkCreateTransactionItemDto[] = [];
  let skipped = 0;

  for (const [i, item] of items.entries()) {
    const rowErrors = validateItem(item);
    if (rowErrors.length > 0) {
      errors.push({ rowIndex: i, message: rowErrors.join('; ') });
      continue;
    }
    const key = dupKeyStr({ date: item.date, amount: item.amount, description: item.description });
    if (existingKeys.has(key)) {
      skipped++;
      continue;
    }
    existingKeys.add(key);
    valid.push(item);
  }

  return { valid, skipped, errors };
}

export async function prefetchExistingKeys(prisma: PrismaService, buildingId: string): Promise<Set<string>> {
  const existing = await prisma.client.transaction.findMany({
    where: { buildingId, isActive: true },
    select: { date: true, amount: true, description: true },
  });
  const keys = new Set<string>();
  for (const tx of existing) {
    keys.add(
      dupKeyStr({
        date: tx.date.toISOString().split('T')[0] ?? '',
        amount: Number(tx.amount),
        description: tx.description,
      }),
    );
  }
  return keys;
}

export async function executeBulkCreate(
  prisma: PrismaService,
  buildingId: string,
  items: BulkCreateTransactionItemDto[],
  fiscalYearStartMonth: number,
): Promise<number> {
  if (items.length === 0) {
    return 0;
  }
  await prisma.client.$transaction(async (tx) => {
    for (const item of items) {
      const date = new Date(item.date);
      await tx.transaction.create({
        data: {
          date,
          description: item.description,
          amount: item.amount,
          type: item.type,
          category: item.category ?? (item.type === 'entrata' ? 'rate' : 'altro'),
          source: 'building',
          buildingId,
          isActive: true,
          fiscalYear: computeFiscalYear(date, fiscalYearStartMonth),
        },
      });
    }
  });
  return items.length;
}

export async function processBulkCreate(
  prisma: PrismaService,
  buildingId: string,
  items: BulkCreateTransactionItemDto[],
): Promise<BulkCreateTransactionsResponseDto> {
  const existingKeys = await prefetchExistingKeys(prisma, buildingId);
  const { valid, skipped, errors } = validateBulkItems(items, existingKeys);
  const building = await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { fiscalYearStartMonth: true },
  });
  const totalCreated = await executeBulkCreate(prisma, buildingId, valid, building?.fiscalYearStartMonth ?? 1);
  return {
    totalProcessed: items.length,
    totalCreated,
    totalSkipped: skipped,
    errors,
  };
}
