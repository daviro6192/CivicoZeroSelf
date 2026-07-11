import { WorkDeductionRowDto, WorkDeductionsResponseDto } from '@civicozero/shared';

export interface DeductionWork {
  amountPaid: number;
  aliquota: number;
}

export interface DeductionUnit {
  id: string;
  number: string;
  millesimi: number;
  condominoName: string;
  condominoCf?: string;
  moroso: boolean;
  versato: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// Dual tracking: the theoretical millesimal share of the works paid with
// bonifico parlante, capped at the amount actually paid by the unit within
// 31/12 and zeroed for delinquent condomini.
export function computeDeductionRows(work: DeductionWork, units: DeductionUnit[]): WorkDeductionRowDto[] {
  const totalMillesimi = units.reduce((sum, unit) => sum + unit.millesimi, 0);
  return units.map((unit) => {
    const quotaTeorica = totalMillesimi > 0 ? round2((work.amountPaid * unit.millesimi) / totalMillesimi) : 0;
    const detraibile = unit.moroso ? 0 : round2(Math.min(quotaTeorica, unit.versato));
    return {
      unitId: unit.id,
      unitNumber: unit.number,
      condominoName: unit.condominoName,
      condominoCf: unit.condominoCf,
      millesimi: unit.millesimi,
      quotaTeorica,
      versato: unit.versato,
      moroso: unit.moroso,
      detraibile,
      detrazione: round2((detraibile * work.aliquota) / 100),
    };
  });
}

// Simplified deterministic .txt layout for the building-works deductions.
// NOTE: not an official layout; validate before any telematic use.
export function buildDeductionsTxt(
  building: { name: string; cf: string },
  deductions: WorkDeductionsResponseDto,
): string {
  const rows: string[][] = [
    [
      'DETRAZIONI',
      String(deductions.fiscalYear),
      building.cf,
      building.name.toUpperCase(),
      deductions.description.toUpperCase(),
      `${String(deductions.aliquota)}%`,
    ],
    ...deductions.rows.map((row) => [
      'UNITA',
      row.unitNumber,
      row.condominoCf ?? '',
      row.condominoName.toUpperCase(),
      row.quotaTeorica.toFixed(2),
      row.versato.toFixed(2),
      row.moroso ? 'MOROSO' : '',
      row.detrazione.toFixed(2),
    ]),
    ['TOTALE', deductions.totalDetrazioni.toFixed(2)],
  ];
  return rows.map((row) => row.join(';')).join('\r\n') + '\r\n';
}
