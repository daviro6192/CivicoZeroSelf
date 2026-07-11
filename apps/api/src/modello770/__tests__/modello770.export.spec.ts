import { buildModello770Txt } from '../modello770.export';

describe('buildModello770Txt', () => {
  it('renders header, st rows and totals with saldo', () => {
    const content = buildModello770Txt({
      buildingName: 'Condominio QA Olimpo',
      buildingCf: '97110020155',
      prospetto: {
        buildingId: 'b1',
        year: 2026,
        righeSt: [
          {
            codiceTributo: '1040',
            referenceMonth: 6,
            referenceYear: 2026,
            amount: 200,
            dueDate: '2026-08-16',
            paidAt: '2026-08-10',
            state: 'paid',
          },
        ],
        totalOperate: 300,
        totalVersate: 200,
        saldo: 100,
        quadrato: false,
      },
    });
    const rows = content.trim().split('\r\n');
    expect(rows[0]).toBe('770;2026;97110020155;CONDOMINIO QA OLIMPO');
    expect(rows[1]).toBe('ST;1040;062026;200.00;2026-08-10;PAID');
    expect(rows[2]).toBe('TOTALI;300.00;200.00;100.00');
  });
});
