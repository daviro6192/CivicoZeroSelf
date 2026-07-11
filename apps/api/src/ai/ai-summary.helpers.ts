import { AiOperationType } from '@prisma/client';
import { ChatMessage } from './openrouter.client';

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

export function buildSummaryMessages(
  operationType: AiOperationType,
  content: string,
  cfg: PromptConfig,
): ChatMessage[] {
  const kind = operationType === 'balance_summary' ? 'consuntivo' : 'preventivo';
  return [
    { role: 'system', content: cfg.systemPrompt },
    {
      role: 'user',
      content: `Bilancio ${kind}. Dati strutturati in JSON:\n\n${content}\n\n${cfg.userPromptInstruction}`,
    },
  ];
}

export function serializeSummaryPayload(payload: Record<string, unknown>): string {
  const rest = { ...payload };
  delete rest.balanceSheetId;
  return JSON.stringify(rest, null, 2);
}

export function isSummaryOperation(operationType: AiOperationType): boolean {
  return operationType === 'balance_summary' || operationType === 'preventivo_summary';
}
