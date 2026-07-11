import { buildF24Tracciato } from '../f24.tracciato';

const DATA = {
  buildingName: 'Condominio QA Olimpo',
  buildingCf: '97110020155',
  dueDate: new Date(Date.UTC(2026, 7, 16)),
  totalAmount: 240,
  lines: [
    { codiceTributo: '1040', referenceMonth: 6, referenceYear: 2026, amount: 200 },
    { codiceTributo: '1020', referenceMonth: 7, referenceYear: 2026, amount: 40 },
  ],
};

describe('buildF24Tracciato', () => {
  it('renders header, erario records and totale footer', () => {
    const tracciato = buildF24Tracciato(DATA);
    const rows = tracciato.trim().split('\r\n');
    expect(rows[0]).toBe('F24;97110020155;CONDOMINIO QA OLIMPO;2026-08-16');
    expect(rows[1]).toBe('ERARIO;1040;0006;2026;200.00');
    expect(rows[2]).toBe('ERARIO;1020;0007;2026;40.00');
    expect(rows[3]).toBe('TOTALE;240.00');
  });

  it('ends with a crlf terminator', () => {
    expect(buildF24Tracciato(DATA).endsWith('\r\n')).toBe(true);
  });
});
