// Simplified deterministic .txt layout for the modello 770 (quadro ST):
// header with the sostituto, one ST record per f24 line, TOTALI footer with
// the operate/versate balance. NOTE: not the official Sogei byte layout;
// validate against the official specifications before telematic submission.

import { Modello770ResponseDto } from '@civicozero/shared';

export interface Modello770ExportData {
  buildingName: string;
  buildingCf: string;
  prospetto: Modello770ResponseDto;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function buildModello770Txt(data: Modello770ExportData): string {
  const { prospetto } = data;
  const rows: string[][] = [
    ['770', String(prospetto.year), data.buildingCf, data.buildingName.toUpperCase()],
    ...prospetto.righeSt.map((riga) => [
      'ST',
      riga.codiceTributo,
      `${pad2(riga.referenceMonth)}${String(riga.referenceYear)}`,
      riga.amount.toFixed(2),
      riga.paidAt ?? '',
      riga.state.toUpperCase(),
    ]),
    ['TOTALI', prospetto.totalOperate.toFixed(2), prospetto.totalVersate.toFixed(2), prospetto.saldo.toFixed(2)],
  ];
  return rows.map((row) => row.join(';')).join('\r\n') + '\r\n';
}
