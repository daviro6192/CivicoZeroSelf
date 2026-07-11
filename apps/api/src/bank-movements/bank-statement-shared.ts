// Shared primitives for the deterministic bank statement parsers.

export interface ParsedBankMovement {
  date: string; // iso yyyy-mm-dd
  amount: number; // always positive
  sign: 'entrata' | 'uscita';
  description: string;
  counterpart?: string;
}

export interface ParsedBankStatement {
  iban?: string;
  movements: ParsedBankMovement[];
  warnings: string[];
}

// Candidate lengths by frequency for italian bank exports (IT first, then common EU).
const IBAN_LENGTHS = [27, 22, 24, 21, 20, 18, 16, 26, 28, 29, 30, 31];

function ibanChecksumValid(candidate: string): boolean {
  const rearranged = candidate.slice(4) + candidate.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const value = /[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of value) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}

function matchIbanAt(compact: string, index: number): string | undefined {
  if (!/^[A-Z]{2}\d{2}/.test(compact.slice(index, index + 4))) {
    return undefined;
  }
  for (const length of IBAN_LENGTHS) {
    const candidate = compact.slice(index, index + length);
    if (candidate.length === length && ibanChecksumValid(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

// Find the first checksum-valid IBAN in a chunk of text, tolerating spaces and
// surrounding words: each line is compacted and scanned with mod-97 validation.
export function findIban(text: string): string | undefined {
  for (const line of text.split(/\r?\n/)) {
    const compact = line.toUpperCase().replace(/[^A-Z0-9]/g, '');
    for (let i = 0; i + 16 <= compact.length; i++) {
      const iban = matchIbanAt(compact, i);
      if (iban) {
        return iban;
      }
    }
  }
  return undefined;
}

export function normalizeIban(iban: string): string {
  return iban.toUpperCase().replace(/\s+/g, '');
}

// Resolve a cleaned "[+-]?[\d.,]+" token, disambiguating italian vs english decimals.
function toNumber(cleaned: string): number | undefined {
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    normalized = cleaned.replace(/,/g, '');
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : undefined;
}

// Parse italian and english decimal formats: "1.234,56", "1,234.56", "1234.56", "-500,00".
// Tolerates currency symbols/codes ("€", "EUR"), spaces and accounting parentheses "(1.234,56)".
export function parseAmount(raw: string): number | undefined {
  const trimmed = raw.trim();
  const parenthesized = /^\(.*\)$/.test(trimmed);
  const cleaned = trimmed.replace(/[^\d.,+-]/g, '');
  if (cleaned === '' || !/^[+-]?[\d.,]+$/.test(cleaned)) {
    return undefined;
  }
  const value = toNumber(cleaned);
  if (value === undefined) {
    return undefined;
  }
  return parenthesized ? -Math.abs(value) : value;
}

function buildDmyDate(day: number, month: number, rawYear: number): string | undefined {
  let year = rawYear;
  if (year < 100) {
    year += year >= 70 ? 1900 : 2000;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }
  return `${String(year)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Parse "dd/mm/yyyy", "dd-mm-yyyy", "dd.mm.yyyy", "yyyy-mm-dd", "dd/mm/yy" into iso yyyy-mm-dd.
// A trailing time part ("15/06/2026 10:30", "2026-06-15T09:00:00") is ignored.
export function parseDate(raw: string): string | undefined {
  const value = raw.trim().split(/[\sT]/)[0] ?? '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) {
    return `${iso[1] ?? ''}-${iso[2] ?? ''}-${iso[3] ?? ''}`;
  }
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(value);
  if (!dmy) {
    return undefined;
  }
  return buildDmyDate(Number(dmy[1]), Number(dmy[2]), Number(dmy[3]));
}
