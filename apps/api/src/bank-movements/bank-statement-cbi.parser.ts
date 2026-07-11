import { ParsedBankMovement, ParsedBankStatement, findIban } from './bank-statement-shared';

// CBI "rendicontazione" text flow: fixed-length records identified by the type
// at the start of each line (RH header, 61 account opening, 62 movement,
// 63 additional description, EF trailer). Movements are matched structurally on
// the 62 records: progressivo(7) + data contabile(GGMMAA) + data valuta(GGMMAA)
// + segno(D/C) + importo in centesimi (15 digits, standard CBI layout).
const CBI_MOVEMENT = /^\s?62(\d{7})(\d{6})(\d{6})([DC])(\d{15})(.*)$/;
const CBI_EXTRA_DESCRIPTION = /^\s?63\d{7}(.*)$/;
const CBI_RECORD = /^\s?(RH|EF|61|62|63|64|65)/;

function cbiDate(raw: string): string {
  const day = raw.slice(0, 2);
  const month = raw.slice(2, 4);
  const yy = Number(raw.slice(4, 6));
  const year = yy >= 70 ? 1900 + yy : 2000 + yy;
  return `${String(year)}-${month}-${day}`;
}

export function isCbiStatement(text: string): boolean {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    return false;
  }
  const recordLines = lines.filter((line) => CBI_RECORD.test(line)).length;
  const movementLines = lines.filter((line) => CBI_MOVEMENT.test(line)).length;
  return movementLines > 0 && recordLines / lines.length > 0.8;
}

// Trailing description on 62 records often starts with the ABI causale and
// bank references: keep only the readable tail.
function cleanDescription(raw: string): string {
  return raw.replace(/^\d+\s*/, '').trim();
}

function collectMovements(lines: string[]): ParsedBankMovement[] {
  const movements: ParsedBankMovement[] = [];
  let current: ParsedBankMovement | undefined;
  for (const line of lines) {
    const movement = CBI_MOVEMENT.exec(line);
    if (movement) {
      current = {
        date: cbiDate(movement[3] ?? ''),
        amount: Number(movement[5]) / 100,
        sign: movement[4] === 'D' ? 'uscita' : 'entrata',
        description: cleanDescription(movement[6] ?? ''),
      };
      movements.push(current);
      continue;
    }
    const extra = CBI_EXTRA_DESCRIPTION.exec(line);
    const text63 = extra ? (extra[1] ?? '').trim() : '';
    if (current && text63) {
      current.description = `${current.description} ${text63}`.trim();
    }
  }
  return movements;
}

export function parseCbiStatement(text: string): ParsedBankStatement {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  const movements = collectMovements(lines);
  for (const movement of movements) {
    if (!movement.description) {
      movement.description = 'Movimento bancario';
    }
  }
  const warnings: string[] = [];
  const iban = findIban(text);
  if (!iban) {
    warnings.push('CBI_IBAN_NOT_FOUND');
  }
  return { iban, movements, warnings };
}
