import { AiOperationType, Prisma } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { AI_DISCLAIMER } from './ai-mime';
import { isSummaryOperation } from './ai-summary.helpers';
import { parseBulkImportResult } from '../bulk-import/bulk-import.helpers';
import { parseBankStatementResult } from './ai-bank-statement.helpers';
import { reconcileItems, loadReconcileDeps } from './ai-bank-statement-reconcile.helpers';
import { parseBalanceImportResult } from './ai-balance-import.helpers';
import { parseEntityExtractionResult, type EntityExtractionType } from './ai-entity-extraction.helpers';

export async function persistDerivedRecord(
  prisma: PrismaService,
  operationType: AiOperationType,
  restored: string,
  payloadObj: Record<string, unknown>,
): Promise<void> {
  if (isSummaryOperation(operationType)) {
    const balanceSheetId = typeof payloadObj.balanceSheetId === 'string' ? payloadObj.balanceSheetId : null;
    if (balanceSheetId) {
      await prisma.client.balanceSheet.update({
        where: { id: balanceSheetId },
        data: { aiSummary: restored, aiSummaryGeneratedAt: new Date() },
      });
    }
  }
  if (operationType === 'document_analysis') {
    const documentId = typeof payloadObj.documentId === 'string' ? payloadObj.documentId : null;
    if (documentId) {
      await prisma.client.document.update({
        where: { id: documentId },
        data: { aiSummary: restored, aiSummaryGeneratedAt: new Date() },
      });
    }
  }
}

export async function parseOperationResult(
  prisma: PrismaService,
  operationType: AiOperationType,
  content: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  if (operationType === 'bulk_import') {
    return parseBulkImportResult(content) as unknown as Record<string, unknown> | null;
  }
  if (operationType === 'bank_parsing') {
    return parseBankResult(prisma, content, payload);
  }
  if (operationType === 'balance_import') {
    return parseBalanceImportResult(content) as unknown as Record<string, unknown> | null;
  }
  if (operationType === 'entity_extraction') {
    const entityType =
      typeof payload.entityType === 'string' ? (payload.entityType as EntityExtractionType) : 'invoice';
    return parseEntityExtractionResult(content, entityType) as unknown as Record<string, unknown> | null;
  }
  return null;
}

async function parseBankResult(
  prisma: PrismaService,
  content: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  const raw = parseBankStatementResult(content);
  if (!raw) {
    return null;
  }
  const buildingId = typeof payload.buildingId === 'string' ? payload.buildingId : null;
  if (!buildingId) {
    return { ...raw, items: raw.items.map((it) => ({ ...it, reconciliation: null })) };
  }
  const deps = await loadReconcileDeps(prisma.client, buildingId);
  return { ...raw, items: reconcileItems(raw.items, deps) };
}

export async function completeJob(
  prisma: PrismaService,
  jobId: string,
  args: {
    restored: string;
    parsed: unknown;
    modelUsed: string;
    tokensTotal: number;
    costUsd: number;
    payloadObj: Record<string, unknown>;
  },
): Promise<void> {
  const inputWarnings = Array.isArray(args.payloadObj.warnings)
    ? (args.payloadObj.warnings as unknown[]).filter((w): w is string => typeof w === 'string')
    : [];
  await prisma.client.aiJob.update({
    where: { id: jobId },
    data: {
      status: 'completed',
      progress: 100,
      result: {
        content: args.restored,
        disclaimer: AI_DISCLAIMER,
        warnings: inputWarnings,
        ...(args.parsed ? { parsed: args.parsed } : {}),
      } as unknown as Prisma.InputJsonValue,
      modelUsed: args.modelUsed,
      tokensUsed: args.tokensTotal,
      costUsd: args.costUsd,
      completedAt: new Date(),
    },
  });
}
