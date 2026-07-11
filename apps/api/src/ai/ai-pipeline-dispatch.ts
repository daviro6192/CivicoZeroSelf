import { AiOperationType } from '@prisma/client';
import { buildSummaryMessages, serializeSummaryPayload, isSummaryOperation } from './ai-summary.helpers';
import { buildBulkImportMessages } from '../bulk-import/bulk-import.helpers';
import { buildBankStatementMessages } from './ai-bank-statement.helpers';
import { buildDocumentAnalysisMessages } from './ai-document-messages.helpers';
import { buildBalanceImportMessages } from './ai-balance-import.helpers';
import { buildEntityExtractionMessages, type EntityExtractionType } from './ai-entity-extraction.helpers';
import type { ChatMessage } from './openrouter.client';
import type { AiConfigData } from './ai-config.defaults';

export function serializeOpPayload(operationType: AiOperationType, payload: Record<string, unknown>): string {
  if (
    operationType === 'document_analysis' ||
    operationType === 'bank_parsing' ||
    operationType === 'entity_extraction'
  ) {
    return typeof payload.content === 'string' ? payload.content : '';
  }
  if (isSummaryOperation(operationType)) {
    return serializeSummaryPayload(payload);
  }
  if (operationType === 'bulk_import') {
    const { headers, sampleRows } = payload;
    return JSON.stringify({ headers, sampleRows }, null, 2);
  }
  return JSON.stringify(payload);
}

export function buildOpMessages(
  operationType: AiOperationType,
  content: string,
  payload: Record<string, unknown>,
  cfg: AiConfigData,
): ChatMessage[] {
  if (operationType === 'document_analysis') {
    return buildDocumentAnalysisMessages(content, payload, cfg);
  }
  if (isSummaryOperation(operationType)) {
    return buildSummaryMessages(operationType, content, cfg);
  }
  if (operationType === 'bulk_import') {
    return buildBulkImportMessages(content, cfg);
  }
  if (operationType === 'bank_parsing') {
    const knownCategories = Array.isArray(payload.knownCategories)
      ? (payload.knownCategories as unknown[]).filter((c): c is string => typeof c === 'string')
      : [];
    return buildBankStatementMessages(content, knownCategories, cfg);
  }
  if (operationType === 'balance_import') {
    const images = Array.isArray(payload.images)
      ? (payload.images as unknown[]).filter((s): s is string => typeof s === 'string')
      : [];
    return buildBalanceImportMessages(images, cfg);
  }
  if (operationType === 'entity_extraction') {
    const entityType =
      typeof payload.entityType === 'string' ? (payload.entityType as EntityExtractionType) : 'invoice';
    return buildEntityExtractionMessages(content, entityType, cfg);
  }
  throw new Error(`Unsupported AI operation: ${operationType}`);
}
