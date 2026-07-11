import { ChatMessage } from './openrouter.client';

const TRANSACTION_TYPES = ['entrata', 'uscita'] as const;
type BankTransactionType = (typeof TRANSACTION_TYPES)[number];

export interface BankStatementItem {
  date: string;
  description: string;
  amount: number;
  type: BankTransactionType;
  category: string;
  confidenceParse: number;
  confidenceCategory: number;
}

export interface BankStatementParsed {
  items: BankStatementItem[];
  truncated: boolean;
  overallConfidence: number;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clamp01(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

function isValidType(value: unknown): value is BankTransactionType {
  return typeof value === 'string' && (TRANSACTION_TYPES as readonly string[]).includes(value);
}

function readNonEmptyTrimmed(r: Record<string, unknown>, key: string): string | null {
  const value = r[key];
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function readBaseFields(r: Record<string, unknown>): { date: string; description: string; category: string } | null {
  const date = readNonEmptyTrimmed(r, 'date');
  if (!date || !ISO_DATE_RE.test(date)) {
    return null;
  }
  const description = readNonEmptyTrimmed(r, 'description');
  if (!description) {
    return null;
  }
  const category = readNonEmptyTrimmed(r, 'category');
  if (!category) {
    return null;
  }
  return { date, description, category };
}

function sanitizeItem(raw: unknown): BankStatementItem | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r = raw as Record<string, unknown>;
  const base = readBaseFields(r);
  if (!base) {
    return null;
  }
  const amount = typeof r.amount === 'number' ? r.amount : Number.NaN;
  if (Number.isNaN(amount) || !isValidType(r.type)) {
    return null;
  }
  return {
    ...base,
    amount,
    type: r.type,
    confidenceParse: clamp01(r.confidenceParse),
    confidenceCategory: clamp01(r.confidenceCategory),
  };
}

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

export function buildBankStatementMessages(
  content: string,
  knownCategories: string[],
  cfg: PromptConfig,
): ChatMessage[] {
  const categoriesHint =
    knownCategories.length > 0
      ? `Categorie gia in uso nello studio (preferiscile quando applicabile): ${knownCategories.join(', ')}.`
      : 'Nessuna categoria storica disponibile: scegli un nome breve e descrittivo per ciascun movimento.';
  return [
    { role: 'system', content: cfg.systemPrompt },
    {
      role: 'user',
      content: `${categoriesHint}\n\nTesto estratto conto (anonimizzato):\n\n${content}\n\n${cfg.userPromptInstruction}`,
    },
  ];
}

export function parseBankStatementResult(content: string): BankStatementParsed | null {
  if (!content) {
    return null;
  }
  const stripped = content
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
  const match = stripped.match(/\{[\s\S]*\}/);
  if (!match) {
    return null;
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    return null;
  }

  const itemsRaw = parsed.items;
  if (!Array.isArray(itemsRaw)) {
    return null;
  }
  const items = itemsRaw.map(sanitizeItem).filter((it): it is BankStatementItem => it !== null);
  const truncated = parsed.truncated === true;
  const overallConfidence =
    items.length === 0 ? 0 : items.reduce((sum, it) => sum + it.confidenceParse, 0) / items.length;

  return { items, truncated, overallConfidence };
}
