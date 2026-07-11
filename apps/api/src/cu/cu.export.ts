// Simplified deterministic .cu text layout (semicolon-separated records):
// header with the sostituto d'imposta, one PERCIPIENTE record per supplier,
// TOTALI footer. NOTE: not the official Sogei byte layout; validate against
// the official specifications before any telematic submission.

export interface CuExportRecord {
  supplierName: string;
  supplierCf: string;
  supplierPiva: string;
  grossAmount: number;
  withholdingAmount: number;
}

export interface CuExportData {
  buildingName: string;
  buildingCf: string;
  year: number;
  records: CuExportRecord[];
}

export function buildCuTracciato(data: CuExportData): string {
  const totalGross = data.records.reduce((sum, record) => sum + record.grossAmount, 0);
  const totalWithholding = data.records.reduce((sum, record) => sum + record.withholdingAmount, 0);
  const rows: string[][] = [
    ['CU', String(data.year), data.buildingCf, data.buildingName.toUpperCase()],
    ...data.records.map((record) => [
      'PERCIPIENTE',
      record.supplierCf || record.supplierPiva,
      record.supplierName.toUpperCase(),
      record.grossAmount.toFixed(2),
      record.withholdingAmount.toFixed(2),
    ]),
    ['TOTALI', totalGross.toFixed(2), totalWithholding.toFixed(2)],
  ];
  return rows.map((row) => row.join(';')).join('\r\n') + '\r\n';
}
