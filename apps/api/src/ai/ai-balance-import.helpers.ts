import type { ChatMessage } from './openrouter.client';

export interface AiBalanceImportLine {
  category: string;
  amount: number;
  notes?: string;
}

export interface AiBalanceImportPayloadOut {
  year: number;
  type: 'preventivo' | 'consuntivo';
  lines: AiBalanceImportLine[];
  confidence: number;
}

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

export function buildBalanceImportMessages(images: string[], cfg: PromptConfig): ChatMessage[] {
  return [
    { role: 'system', content: cfg.systemPrompt },
    {
      role: 'user',
      content: [
        { type: 'text', text: cfg.userPromptInstruction },
        ...images.map((url) => ({ type: 'image_url' as const, image_url: { url } })),
      ],
    },
  ];
}

function stripJsonFence(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
  const inner = fenced && typeof fenced[1] === 'string' ? fenced[1] : raw;
  return inner.trim();
}

export function parseBalanceImportResult(raw: string): AiBalanceImportPayloadOut | null {
  try {
    const parsed = JSON.parse(stripJsonFence(raw)) as Record<string, unknown> | null;
    if (parsed === null || typeof parsed !== 'object') {
      return null;
    }
    const year = typeof parsed.year === 'number' ? parsed.year : 0;
    const type = parsed.type === 'consuntivo' ? 'consuntivo' : 'preventivo';
    const confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0;
    const lines = Array.isArray(parsed.lines)
      ? parsed.lines
          .map((l) => (typeof l === 'object' && l !== null ? (l as Record<string, unknown>) : null))
          .filter((l): l is Record<string, unknown> => l !== null)
          .map((l) => ({
            category: typeof l.category === 'string' ? l.category : '',
            amount: typeof l.amount === 'number' ? l.amount : 0,
            notes: typeof l.notes === 'string' ? l.notes : undefined,
          }))
          .filter((l) => l.category.length > 0 && l.amount > 0)
      : [];
    return { year, type, lines, confidence };
  } catch {
    return null;
  }
}
