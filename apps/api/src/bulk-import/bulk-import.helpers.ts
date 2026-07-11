import { ChatMessage } from '../ai/openrouter.client';

export interface ParsedSamples {
  headers: string[];
  sampleRows: Record<string, string>[];
}

const SAMPLE_LIMIT = 5;
const SUPPORTED_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'codiceFiscale', 'unitNumber', 'titolo'] as const;
type SupportedField = (typeof SUPPORTED_FIELDS)[number];

export interface BulkImportParsed {
  columnMapping: Partial<Record<SupportedField, string>>;
  confidence: number;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let buf = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        buf += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      out.push(buf);
      buf = '';
    } else {
      buf += c ?? '';
    }
  }
  out.push(buf);
  return out.map((s) => s.trim());
}

export function parseHeadersAndSamples(text: string): ParsedSamples {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length === 0) {
    return { headers: [], sampleRows: [] };
  }
  const headers = splitCsvLine(lines[0] ?? '');
  const sampleRows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length && sampleRows.length < SAMPLE_LIMIT; i += 1) {
    const cells = splitCsvLine(lines[i] ?? '');
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });
    sampleRows.push(row);
  }
  return { headers, sampleRows };
}

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

export function buildBulkImportMessages(content: string, cfg: PromptConfig): ChatMessage[] {
  return [
    { role: 'system', content: cfg.systemPrompt },
    {
      role: 'user',
      content: `Headers e sample (anonimizzati):\n\n${content}\n\n${cfg.userPromptInstruction}`,
    },
  ];
}

export function parseBulkImportResult(content: string): BulkImportParsed | null {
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
  try {
    const parsed = JSON.parse(match[0]) as Record<string, unknown>;
    const mappingRaw = parsed.columnMapping;
    if (!mappingRaw || typeof mappingRaw !== 'object') {
      return null;
    }
    const mapping = mappingRaw as Record<string, unknown>;
    const result: Partial<Record<SupportedField, string>> = {};
    for (const field of SUPPORTED_FIELDS) {
      const value = mapping[field];
      if (typeof value === 'string' && value.trim() !== '') {
        result[field] = value;
      }
    }
    const confRaw = parsed.confidence;
    const confidence = typeof confRaw === 'number' ? Math.max(0, Math.min(1, confRaw)) : 0;
    return { columnMapping: result, confidence };
  } catch {
    return null;
  }
}
