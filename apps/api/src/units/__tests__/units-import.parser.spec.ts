import * as XLSX from 'xlsx';
import { parseUnitsFile, ImportFile } from '../units-import.parser';

function csvFile(content: string, name = 'unita.csv'): ImportFile {
  return { buffer: Buffer.from(content, 'utf8'), originalname: name, mimetype: 'text/csv' };
}

function xlsxFile(rows: string[][], name = 'unita.xlsx'): ImportFile {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Unita');
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return { buffer, originalname: name, mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
}

describe('parseUnitsFile', () => {
  it('parses a semicolon csv with italian headers and comma decimals', () => {
    const csv = ['numero;piano;tipo;superficie;millesimi', '12A;3;appartamento;85,5;45,5'].join('\n');
    const result = parseUnitsFile(csvFile(csv));
    expect(result.recognizedFields).toEqual(expect.arrayContaining(['number', 'floor', 'type', 'sqm', 'millesimi']));
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual({
      row: 2,
      values: { number: '12A', floor: '3', type: 'appartamento', sqm: '85,5', millesimi: '45,5' },
    });
  });

  it('parses a comma-delimited csv', () => {
    const csv = ['numero,piano,tipo,superficie,millesimi', '1,0,ufficio,50.5,10'].join('\n');
    const result = parseUnitsFile(csvFile(csv));
    expect(result.rows[0]?.values).toEqual({
      number: '1',
      floor: '0',
      type: 'ufficio',
      sqm: '50.5',
      millesimi: '10',
    });
  });

  it('matches headers case-insensitively and via aliases', () => {
    const csv = [
      'Numero;Piano;Tipo;MQ;Millesimi;Categoria Catastale;Rendita Catastale;Occupanti',
      '5;1;negozio;40;30;A/2;750,00;2',
    ].join('\n');
    const result = parseUnitsFile(csvFile(csv));
    expect(result.recognizedFields).toEqual(
      expect.arrayContaining(['number', 'sqm', 'categoriaCatastale', 'renditaCatastale', 'occupantsCount']),
    );
    expect(result.rows[0]?.values.categoriaCatastale).toBe('A/2');
    expect(result.rows[0]?.values.renditaCatastale).toBe('750,00');
  });

  it('skips fully empty rows', () => {
    const csv = ['numero;piano;tipo;superficie;millesimi', '1;0;box auto;12;5', ';;;;', '2;1;cantina;8;3'].join('\n');
    const result = parseUnitsFile(csvFile(csv));
    expect(result.rows.map((r) => r.row)).toEqual([2, 4]);
  });

  it('parses an xlsx buffer', () => {
    const rows = [
      ['numero', 'piano', 'tipo', 'superficie', 'millesimi'],
      ['10', '2', 'appartamento', '90', '55'],
    ];
    const result = parseUnitsFile(xlsxFile(rows));
    expect(result.recognizedFields).toContain('number');
    expect(result.rows[0]?.values.number).toBe('10');
    expect(result.rows[0]?.values.type).toBe('appartamento');
  });

  it('returns empty result for a file without rows', () => {
    expect(parseUnitsFile(csvFile(''))).toEqual({ recognizedFields: [], rows: [] });
  });
});
