import { Injectable } from '@nestjs/common';

export interface AnonymizeOptions {
  denyList?: string[];
}

export interface AnonymizeResult {
  text: string;
  map: ReadonlyMap<string, string>;
}

interface PatternDef {
  kind: 'CF' | 'IBAN' | 'EMAIL' | 'PHONE';
  regex: RegExp;
}

const PATTERNS: readonly PatternDef[] = [
  { kind: 'CF', regex: /\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi },
  { kind: 'IBAN', regex: /\b[A-Z]{2}\d{2}[A-Z\d]{11,30}\b/g },
  { kind: 'EMAIL', regex: /\b[\w._%+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g },
  {
    kind: 'PHONE',
    regex: /(?:\+39\s?)?(?:0\d{1,3}[\s.\/-]?\d{5,8}|3\d{2}[\s.\/-]?\d{3}[\s.\/-]?\d{4})/g,
  },
];

const REGEX_ESCAPE = /[.*+?^${}()|[\]\\]/g;

function escapeRegex(value: string): string {
  return value.replace(REGEX_ESCAPE, '\\$&');
}

@Injectable()
export class AiAnonymizerService {
  anonymize(text: string, opts?: AnonymizeOptions): AnonymizeResult {
    const map = new Map<string, string>();
    const seen = new Map<string, string>();
    const counters: Record<PatternDef['kind'] | 'NAME', number> = {
      CF: 0,
      IBAN: 0,
      EMAIL: 0,
      PHONE: 0,
      NAME: 0,
    };

    let result = text;

    for (const pattern of PATTERNS) {
      result = result.replace(pattern.regex, (match) => {
        const existing = seen.get(match);
        if (existing) {
          return existing;
        }
        counters[pattern.kind] += 1;
        const placeholder = `[${pattern.kind}_${String(counters[pattern.kind])}]`;
        map.set(placeholder, match);
        seen.set(match, placeholder);
        return placeholder;
      });
    }

    for (const name of opts?.denyList ?? []) {
      if (!name.trim()) {
        continue;
      }
      const regex = new RegExp(`\\b${escapeRegex(name)}\\b`, 'gi');
      result = result.replace(regex, (match) => {
        const key = match.toLowerCase();
        const existing = seen.get(key);
        if (existing) {
          return existing;
        }
        counters.NAME += 1;
        const placeholder = `[NAME_${String(counters.NAME)}]`;
        map.set(placeholder, match);
        seen.set(key, placeholder);
        return placeholder;
      });
    }

    return { text: result, map };
  }

  deanonymize(text: string, map: ReadonlyMap<string, string>): string {
    let result = text;
    for (const [placeholder, original] of map) {
      result = result.split(placeholder).join(original);
    }
    return result;
  }
}
