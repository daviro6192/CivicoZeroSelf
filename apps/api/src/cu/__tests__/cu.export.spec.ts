import { buildCuTracciato } from '../cu.export';

const DATA = {
  buildingName: 'Condominio QA Olimpo',
  buildingCf: '97110020155',
  year: 2026,
  records: [
    {
      supplierName: 'Studio Verdi',
      supplierCf: 'VRDPLA70A01H501X',
      supplierPiva: '99887766554',
      grossAmount: 1500,
      withholdingAmount: 300,
    },
    { supplierName: 'Impresa Blu', supplierCf: '', supplierPiva: '01234567890', grossAmount: 0, withholdingAmount: 0 },
  ],
};

describe('buildCuTracciato', () => {
  it('renders header, one percipiente record per supplier and totals', () => {
    const rows = buildCuTracciato(DATA).trim().split('\r\n');
    expect(rows[0]).toBe('CU;2026;97110020155;CONDOMINIO QA OLIMPO');
    expect(rows[1]).toBe('PERCIPIENTE;VRDPLA70A01H501X;STUDIO VERDI;1500.00;300.00');
    expect(rows[2]).toBe('PERCIPIENTE;01234567890;IMPRESA BLU;0.00;0.00');
    expect(rows[3]).toBe('TOTALI;1500.00;300.00');
  });

  it('falls back to the piva when the cf is missing', () => {
    const tracciato = buildCuTracciato(DATA);
    expect(tracciato).toContain('PERCIPIENTE;01234567890;');
  });
});
