import { Prisma } from '@prisma/client';
import { AccountResponseDto, JournalEntryResponseDto } from '@civicozero/shared';

export const ACCOUNT_INCLUDE = {
  _count: { select: { children: true, journalLines: true } },
} as const;

export const ENTRY_INCLUDE = {
  lines: { include: { account: { select: { code: true, name: true } } } },
  reversedBy: { select: { id: true } },
} as const;

export type AccountWithCounts = Prisma.AccountGetPayload<{ include: typeof ACCOUNT_INCLUDE }>;
export type EntryWithLines = Prisma.JournalEntryGetPayload<{ include: typeof ENTRY_INCLUDE }>;

function notaText(nota: Prisma.JsonValue | null): string | undefined {
  if (nota && typeof nota === 'object' && !Array.isArray(nota) && typeof nota.text === 'string') {
    return nota.text;
  }
  return undefined;
}

export function mapAccountToResponse(account: AccountWithCounts): AccountResponseDto {
  const dto = new AccountResponseDto();
  dto.id = account.id;
  dto.code = account.code;
  dto.name = account.name;
  dto.type = account.type;
  dto.parentId = account.parentId ?? undefined;
  dto.buildingId = account.buildingId;
  dto.notaIntegrativa = notaText(account.notaIntegrativa);
  dto.isActive = account.isActive;
  dto.childrenCount = account._count.children;
  dto.linesCount = account._count.journalLines;
  return dto;
}

export function mapEntryToResponse(entry: EntryWithLines): JournalEntryResponseDto {
  const dto = new JournalEntryResponseDto();
  dto.id = entry.id;
  dto.date = entry.date.toISOString().slice(0, 10);
  dto.description = entry.description;
  dto.buildingId = entry.buildingId;
  dto.fiscalYear = entry.fiscalYear;
  dto.sourceType = entry.sourceType;
  dto.sourceId = entry.sourceId ?? undefined;
  dto.lockedAt = entry.lockedAt ? entry.lockedAt.toISOString() : undefined;
  dto.reversalOfId = entry.reversalOfId ?? undefined;
  dto.reversedById = entry.reversedBy?.id;
  dto.lines = entry.lines.map((line) => ({
    id: line.id,
    accountId: line.accountId,
    accountCode: line.account.code,
    accountName: line.account.name,
    debit: Number(line.debit),
    credit: Number(line.credit),
  }));
  dto.totalDebit = dto.lines.reduce((sum, line) => sum + line.debit, 0);
  dto.totalCredit = dto.lines.reduce((sum, line) => sum + line.credit, 0);
  dto.createdAt = entry.createdAt.toISOString();
  return dto;
}
