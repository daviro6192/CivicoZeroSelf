import { ParsedBankMovement, ParsedBankStatement, findIban, parseAmount, parseDate } from './bank-statement-shared';

const DATE_HEADERS = ['data valuta', 'data contabile', 'data operazione', 'data', 'date', 'valuta'];
const SINGLE_AMOUNT_HEADERS = ['importo', 'amount', 'movimento'];
const DEBIT_HEADERS = ['dare', 'uscite', 'addebiti', 'debit'];
const CREDIT_HEADERS = ['avere', 'entrate', 'accrediti', 'credit'];
const DESCRIPTION_HEADERS = ['descrizione', 'causale', 'description', 'dettagli', 'operazione'];
const COUNTERPART_HEADERS = ['controparte', 'beneficiario', 'ordinante'];

interface ColumnMapping {
  date: number;
  amount?: number;
  debit?: number;
  credit?: number;
  description?: number;
  counterpart?: number;
}

// Order encodes the tie-break priority: italian exports overwhelmingly use ';',
// and ',' doubles as the decimal separator, so it must never win a tie.
const SEPARATORS = [';', '\t', ','];

// Pick the separator that appears on the most sample lines. Counting per-line
// presence (not raw occurrences) prevents decimal commas from flipping a
// semicolon-delimited file to comma-delimited.
function detectSeparator(lines: string[]): string {
  const sample = lines.slice(0, 20);
  let best = SEPARATORS[0] ?? ';';
  let bestScore = -1;
  for (const separator of SEPARATORS) {
    const score = sample.filter((line) => line.includes(separator)).length;
    if (score > bestScore) {
      bestScore = score;
      best = separator;
    }
  }
  return best;
}

// Minimal csv line splitter honoring double quotes.
export function splitCsvLine(line: string, separator: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i] ?? '';
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === separator && !quoted) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

function headerIndex(cells: string[], candidates: string[]): number | undefined {
  for (const candidate of candidates) {
    const index = cells.findIndex((cell) => cell.toLowerCase().includes(candidate));
    if (index >= 0) {
      return index;
    }
  }
  return undefined;
}

function hasAmountHeader(cells: string[]): boolean {
  return (
    headerIndex(cells, SINGLE_AMOUNT_HEADERS) !== undefined ||
    headerIndex(cells, DEBIT_HEADERS) !== undefined ||
    headerIndex(cells, CREDIT_HEADERS) !== undefined
  );
}

function detectMapping(cells: string[]): ColumnMapping | undefined {
  const date = headerIndex(cells, DATE_HEADERS);
  if (date === undefined || !hasAmountHeader(cells)) {
    return undefined;
  }
  return {
    date,
    amount: headerIndex(cells, SINGLE_AMOUNT_HEADERS),
    debit: headerIndex(cells, DEBIT_HEADERS),
    credit: headerIndex(cells, CREDIT_HEADERS),
    description: headerIndex(cells, DESCRIPTION_HEADERS),
    counterpart: headerIndex(cells, COUNTERPART_HEADERS),
  };
}

// Explain why no header row matched so the import can surface a precise error.
function headerFailureReason(rows: string[][]): string {
  for (const cells of rows) {
    const hasDate = headerIndex(cells, DATE_HEADERS) !== undefined;
    if (hasDate && !hasAmountHeader(cells)) {
      return 'AMOUNT_COLUMN_NOT_FOUND';
    }
    if (!hasDate && hasAmountHeader(cells)) {
      return 'DATE_COLUMN_NOT_FOUND';
    }
  }
  return 'CSV_HEADER_NOT_FOUND';
}

interface SignedAmount {
  amount: number;
  sign: 'entrata' | 'uscita';
}

function cellAmount(cells: string[], index: number | undefined): number | undefined {
  if (index === undefined) {
    return undefined;
  }
  const value = parseAmount(cells[index] ?? '');
  return value !== undefined && value !== 0 ? value : undefined;
}

function resolveAmount(cells: string[], mapping: ColumnMapping): SignedAmount | undefined {
  const single = cellAmount(cells, mapping.amount);
  if (single !== undefined) {
    return { amount: Math.abs(single), sign: single < 0 ? 'uscita' : 'entrata' };
  }
  const debit = cellAmount(cells, mapping.debit);
  if (debit !== undefined) {
    return { amount: Math.abs(debit), sign: 'uscita' };
  }
  const credit = cellAmount(cells, mapping.credit);
  if (credit !== undefined) {
    return { amount: Math.abs(credit), sign: 'entrata' };
  }
  return undefined;
}

function rowToMovement(cells: string[], mapping: ColumnMapping): ParsedBankMovement | undefined {
  const date = parseDate(cells[mapping.date] ?? '');
  if (!date) {
    return undefined;
  }
  const signed = resolveAmount(cells, mapping);
  if (!signed) {
    return undefined;
  }
  const description = mapping.description !== undefined ? (cells[mapping.description] ?? '') : '';
  const counterpart = mapping.counterpart !== undefined ? cells[mapping.counterpart] : undefined;
  return {
    date,
    amount: signed.amount,
    sign: signed.sign,
    description: description || 'Movimento bancario',
    counterpart: counterpart?.trim() || undefined,
  };
}

const HEADER_SCAN_LIMIT = 30;

// Skip preamble rows (account header, saldo, filters) and return the header row index.
function findHeaderRow(rows: string[][]): { mapping?: ColumnMapping; headerRow: number } {
  for (let i = 0; i < Math.min(rows.length, HEADER_SCAN_LIMIT); i++) {
    const mapping = detectMapping(rows[i] ?? []);
    if (mapping) {
      return { mapping, headerRow: i };
    }
  }
  return { headerRow: -1 };
}

function collectRows(rows: string[][], mapping: ColumnMapping): { movements: ParsedBankMovement[]; skipped: number } {
  const movements: ParsedBankMovement[] = [];
  let skipped = 0;
  for (const cells of rows) {
    const movement = rowToMovement(cells, mapping);
    if (movement) {
      movements.push(movement);
    } else {
      skipped++;
    }
  }
  return { movements, skipped };
}

// Deterministic csv parser: finds the header row, maps well-known columns, parses data rows.
export function parseCsvStatement(text: string): ParsedBankStatement {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  const separator = detectSeparator(lines);
  const rows = lines.map((line) => splitCsvLine(line, separator));
  const iban = findIban(text);
  const { mapping, headerRow } = findHeaderRow(rows);
  if (!mapping) {
    return { iban, movements: [], warnings: [headerFailureReason(rows.slice(0, HEADER_SCAN_LIMIT))] };
  }
  const { movements, skipped } = collectRows(rows.slice(headerRow + 1), mapping);
  const warnings: string[] = [];
  if (skipped > 0) {
    warnings.push(`SKIPPED_ROWS:${String(skipped)}`);
  }
  if (movements.length === 0) {
    warnings.push('NO_MOVEMENT_ROWS');
  }
  return { iban, movements, warnings };
}
