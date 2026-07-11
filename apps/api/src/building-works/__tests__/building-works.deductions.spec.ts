import { computeDeductionRows, buildDeductionsTxt } from '../building-works.deductions';

const WORK = { amountPaid: 10000, aliquota: 50 };

const UNITS = [
  {
    id: 'u1',
    number: 'A1',
    millesimi: 500,
    condominoName: 'Mario Rossi',
    condominoCf: 'RSSMRA',
    moroso: false,
    versato: 5000,
  },
  {
    id: 'u2',
    number: 'A2',
    millesimi: 300,
    condominoName: 'Luca Bianchi',
    condominoCf: undefined,
    moroso: false,
    versato: 1000,
  },
  {
    id: 'u3',
    number: 'A3',
    millesimi: 200,
    condominoName: 'Anna Verdi',
    condominoCf: 'VRDNNA',
    moroso: true,
    versato: 2000,
  },
];

describe('computeDeductionRows', () => {
  it('splits by millesimi, caps at the paid amount and zeroes delinquents', () => {
    const rows = computeDeductionRows(WORK, UNITS);
    expect(rows[0]).toEqual(
      expect.objectContaining({ quotaTeorica: 5000, versato: 5000, detraibile: 5000, detrazione: 2500 }),
    );
    // versato 1000 below the 3000 share: capped
    expect(rows[1]).toEqual(
      expect.objectContaining({ quotaTeorica: 3000, versato: 1000, detraibile: 1000, detrazione: 500 }),
    );
    // delinquent: zeroed regardless of the paid amount
    expect(rows[2]).toEqual(
      expect.objectContaining({ quotaTeorica: 2000, moroso: true, detraibile: 0, detrazione: 0 }),
    );
  });

  it('handles a building without millesimi', () => {
    const rows = computeDeductionRows(WORK, [{ ...UNITS[0], millesimi: 0 } as never]);
    expect(rows[0]?.quotaTeorica).toBe(0);
  });
});

describe('buildDeductionsTxt', () => {
  it('renders header, one row per unit and the total', () => {
    const rows = computeDeductionRows(WORK, UNITS);
    const txt = buildDeductionsTxt(
      { name: 'Condominio QA Olimpo', cf: '97110020155' },
      {
        workId: 'w1',
        description: 'Rifacimento facciata',
        aliquota: 50,
        fiscalYear: 2026,
        amountPaid: 10000,
        rows,
        totalDetrazioni: 3000,
      },
    );
    const lines = txt.trim().split('\r\n');
    expect(lines[0]).toBe('DETRAZIONI;2026;97110020155;CONDOMINIO QA OLIMPO;RIFACIMENTO FACCIATA;50%');
    expect(lines[1]).toBe('UNITA;A1;RSSMRA;MARIO ROSSI;5000.00;5000.00;;2500.00');
    expect(lines[3]).toBe('UNITA;A3;VRDNNA;ANNA VERDI;2000.00;2000.00;MOROSO;0.00');
    expect(lines[4]).toBe('TOTALE;3000.00');
  });
});
