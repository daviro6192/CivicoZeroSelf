import { BadRequestException } from '@nestjs/common';
import * as xlsx from 'xlsx';
import { parseBankStatementFile } from '../bank-statement.parser';

function xlsxBuffer(): Buffer {
  const sheet = xlsx.utils.aoa_to_sheet([
    ['Conto', 'IT60X0542811101000000123456'],
    [],
    ['Data valuta', 'Descrizione', 'Importo'],
    ['15/06/2026', 'Bonifico rata', '525,00'],
    ['16/06/2026', 'Fattura pulizie', '-1.220,00'],
  ]);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, sheet, 'Movimenti');
  return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('parseBankStatementFile', () => {
  it('parses an xlsx statement through the csv pipeline', async () => {
    const result = await parseBankStatementFile({ buffer: xlsxBuffer(), originalname: 'estratto.xlsx' });
    expect(result.iban).toBe('IT60X0542811101000000123456');
    expect(result.movements).toHaveLength(2);
    expect(result.movements[1]).toMatchObject({ amount: 1220, sign: 'uscita' });
  });

  it('parses a csv statement by extension', async () => {
    const csv = Buffer.from('Data;Importo;Descrizione\n15/06/2026;100,00;test');
    const result = await parseBankStatementFile({ buffer: csv, originalname: 'estratto.csv' });
    expect(result.movements).toHaveLength(1);
  });

  it('decodes latin1/windows-1252 encoded statements', async () => {
    const latin1 = Buffer.from('Data;Descrizione;Importo\n15/06/2026;Società Alfa;100,00', 'latin1');
    const result = await parseBankStatementFile({ buffer: latin1, originalname: 'estratto.csv' });
    expect(result.movements[0]?.description).toBe('Società Alfa');
  });

  it('strips a utf-8 bom before the header', async () => {
    const bom = Buffer.from([0xef, 0xbb, 0xbf]);
    const body = Buffer.from('Data;Importo;Descrizione\n15/06/2026;100,00;ok');
    const result = await parseBankStatementFile({ buffer: Buffer.concat([bom, body]), originalname: 'estratto.csv' });
    expect(result.movements).toHaveLength(1);
  });

  it('rejects an empty file', async () => {
    await expect(parseBankStatementFile({ buffer: Buffer.from(''), originalname: 'vuoto.csv' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('detects cbi content inside txt files', async () => {
    const cbi = Buffer.from(' RH1234567\n 620000001150626150626D0000000122000048 PAGAMENTO\n EF1234567');
    const result = await parseBankStatementFile({ buffer: cbi, originalname: 'flusso.txt' });
    expect(result.movements).toHaveLength(1);
    expect(result.movements[0]?.sign).toBe('uscita');
  });

  it('rejects unsupported extensions', async () => {
    await expect(parseBankStatementFile({ buffer: Buffer.from('x'), originalname: 'estratto.pdf' })).rejects.toThrow(
      BadRequestException,
    );
  });
});
