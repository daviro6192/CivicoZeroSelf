import type { ChatMessage } from './openrouter.client';

export type EntityExtractionType = 'invoice' | 'balance_sheet' | 'assembly';

export interface ExtractedInvoice {
  number: string;
  issueDate: string;
  dueDate: string | null;
  amount: number;
  description: string | null;
  supplierName: string;
  supplierVat: string | null;
  supplierTaxId: string | null;
  paymentMethod: string | null;
  confidence: number;
}

export interface ExtractedBalanceSheetLine {
  category: string;
  amount: number;
  notes?: string;
}

export interface ExtractedBalanceSheet {
  year: number;
  type: 'preventivo' | 'consuntivo';
  total: number;
  lines: ExtractedBalanceSheetLine[];
  confidence: number;
}

export interface ExtractedAssemblyAgendaItem {
  title: string;
  description?: string;
}

export interface ExtractedAssembly {
  title: string;
  type: 'ordinaria' | 'straordinaria';
  date: string;
  time: string;
  location: string;
  convocation: 'first' | 'second' | null;
  agendaItems: ExtractedAssemblyAgendaItem[];
  confidence: number;
}

export type EntityExtractionResult =
  | { entityType: 'invoice'; data: ExtractedInvoice }
  | { entityType: 'balance_sheet'; data: ExtractedBalanceSheet }
  | { entityType: 'assembly'; data: ExtractedAssembly };

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

const INVOICE_SCHEMA = `{
  "number": "string (numero fattura/identificativo)",
  "issueDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD | null",
  "amount": "number (importo totale, positivo)",
  "description": "string | null (breve descrizione)",
  "supplierName": "string (ragione sociale fornitore)",
  "supplierVat": "string | null (partita iva)",
  "supplierTaxId": "string | null (codice fiscale)",
  "paymentMethod": "string | null (bonifico, contanti, ...)",
  "confidence": "number 0..1"
}`;

const BALANCE_SHEET_SCHEMA = `{
  "year": "number (anno bilancio)",
  "type": "preventivo | consuntivo",
  "total": "number (totale)",
  "lines": [{"category": "string snake_case", "amount": "number", "notes": "string?"}],
  "confidence": "number 0..1"
}`;

const ASSEMBLY_SCHEMA = `{
  "title": "string (titolo assemblea)",
  "type": "ordinaria | straordinaria",
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "location": "string",
  "convocation": "first | second | null",
  "agendaItems": [{"title": "string", "description": "string?"}],
  "confidence": "number 0..1"
}`;

function schemaFor(entityType: EntityExtractionType): string {
  if (entityType === 'invoice') {
    return INVOICE_SCHEMA;
  }
  if (entityType === 'balance_sheet') {
    return BALANCE_SHEET_SCHEMA;
  }
  return ASSEMBLY_SCHEMA;
}

function labelFor(entityType: EntityExtractionType): string {
  if (entityType === 'invoice') {
    return 'fattura';
  }
  if (entityType === 'balance_sheet') {
    return 'bilancio';
  }
  return 'assemblea';
}

function buildUserPrompt(entityType: EntityExtractionType, content: string): string {
  const schema = schemaFor(entityType);
  const label = labelFor(entityType);
  return [
    `Estrai i dati di una ${label} dal documento.`,
    'Rispondi SOLO con JSON valido seguendo questo schema (no markdown, no fence):',
    '',
    schema,
    '',
    '=== DOCUMENTO ===',
    content,
  ].join('\n');
}

export function buildEntityExtractionMessages(
  content: string,
  entityType: EntityExtractionType,
  cfg: PromptConfig,
): ChatMessage[] {
  return [
    { role: 'system', content: cfg.systemPrompt },
    { role: 'user', content: buildUserPrompt(entityType, content) },
  ];
}

function stripJsonFence(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  const inner = fenced && typeof fenced[1] === 'string' ? fenced[1] : raw;
  return inner.trim();
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function tryParseObject(raw: string): Record<string, unknown> | null {
  try {
    return asObject(JSON.parse(stripJsonFence(raw)) as unknown);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }
    try {
      return asObject(JSON.parse(match[0]) as unknown);
    } catch {
      return null;
    }
  }
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function asNumber(v: unknown): number {
  if (typeof v === 'number') {
    return v;
  }
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function asConfidence(v: unknown): number {
  const n = asNumber(v);
  return Math.max(0, Math.min(1, n));
}

function parseInvoice(o: Record<string, unknown>): ExtractedInvoice {
  return {
    number: asString(o.number),
    issueDate: asString(o.issueDate),
    dueDate: asNullableString(o.dueDate),
    amount: asNumber(o.amount),
    description: asNullableString(o.description),
    supplierName: asString(o.supplierName),
    supplierVat: asNullableString(o.supplierVat),
    supplierTaxId: asNullableString(o.supplierTaxId),
    paymentMethod: asNullableString(o.paymentMethod),
    confidence: asConfidence(o.confidence),
  };
}

function parseBalanceSheet(o: Record<string, unknown>): ExtractedBalanceSheet {
  const type = o.type === 'consuntivo' ? 'consuntivo' : 'preventivo';
  const lines = Array.isArray(o.lines)
    ? o.lines
        .map((l) => (typeof l === 'object' && l !== null ? (l as Record<string, unknown>) : null))
        .filter((l): l is Record<string, unknown> => l !== null)
        .map((l) => ({
          category: asString(l.category),
          amount: asNumber(l.amount),
          notes: typeof l.notes === 'string' && l.notes.length > 0 ? l.notes : undefined,
        }))
        .filter((l) => l.category.length > 0)
    : [];
  return {
    year: asNumber(o.year),
    type,
    total: asNumber(o.total),
    lines,
    confidence: asConfidence(o.confidence),
  };
}

function parseAssembly(o: Record<string, unknown>): ExtractedAssembly {
  const type = o.type === 'straordinaria' ? 'straordinaria' : 'ordinaria';
  const convRaw = typeof o.convocation === 'string' ? o.convocation : null;
  const convocation = convRaw === 'first' || convRaw === 'second' ? convRaw : null;
  const agendaItems = Array.isArray(o.agendaItems)
    ? o.agendaItems
        .map((i) => (typeof i === 'object' && i !== null ? (i as Record<string, unknown>) : null))
        .filter((i): i is Record<string, unknown> => i !== null)
        .map((i) => ({
          title: asString(i.title),
          description: typeof i.description === 'string' && i.description.length > 0 ? i.description : undefined,
        }))
        .filter((i) => i.title.length > 0)
    : [];
  return {
    title: asString(o.title),
    type,
    date: asString(o.date),
    time: asString(o.time),
    location: asString(o.location),
    convocation,
    agendaItems,
    confidence: asConfidence(o.confidence),
  };
}

export function parseEntityExtractionResult(
  raw: string,
  entityType: EntityExtractionType,
): EntityExtractionResult | null {
  const obj = tryParseObject(raw);
  if (!obj) {
    return null;
  }
  if (entityType === 'invoice') {
    return { entityType: 'invoice', data: parseInvoice(obj) };
  }
  if (entityType === 'balance_sheet') {
    return { entityType: 'balance_sheet', data: parseBalanceSheet(obj) };
  }
  return { entityType: 'assembly', data: parseAssembly(obj) };
}
