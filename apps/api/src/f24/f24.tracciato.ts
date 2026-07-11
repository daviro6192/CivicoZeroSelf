// Simplified deterministic .f24 text layout: one semicolon-separated record
// per row (header, one ERARIO record per line, TOTALE footer).
// NOTE: this is not the official CBI/Entratel byte layout; validate against
// the official specifications before any telematic submission.

export interface F24TracciatoLine {
  codiceTributo: string;
  referenceMonth: number;
  referenceYear: number;
  amount: number;
}

export interface F24TracciatoData {
  buildingName: string;
  buildingCf: string;
  dueDate: Date;
  totalAmount: number;
  lines: F24TracciatoLine[];
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function buildF24Tracciato(data: F24TracciatoData): string {
  const rows: string[][] = [
    ['F24', data.buildingCf, data.buildingName.toUpperCase(), data.dueDate.toISOString().slice(0, 10)],
    ...data.lines.map((line) => [
      'ERARIO',
      line.codiceTributo,
      `00${pad2(line.referenceMonth)}`,
      String(line.referenceYear),
      line.amount.toFixed(2),
    ]),
    ['TOTALE', data.totalAmount.toFixed(2)],
  ];
  return rows.map((row) => row.join(';')).join('\r\n') + '\r\n';
}
