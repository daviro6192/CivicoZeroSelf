import { parseCbiStatement, isCbiStatement } from '../bank-statement-cbi.parser';

// Synthetic CBI flow: RH header, 61 account record carrying the iban,
// 62 movement records (progressivo, data contabile, data valuta, D/C, centesimi),
// 63 additional descriptions, EF trailer.
const CBI_FLOW = ` RH1234567
 61000000105428IT60X0542811101000000123456
 620000001150626150626D00000000012200048 PAGAMENTO FATTURA
 630000001PULIZIE SPLENDIDE SRL
 620000002160626160626C00000000005250048 BONIFICO RATA
 630000002ROSSI MARIO Q2 2026
 EF1234567`;

describe('isCbiStatement', () => {
  it('recognizes a cbi flow', () => {
    expect(isCbiStatement(CBI_FLOW)).toBe(true);
  });

  it('rejects a csv', () => {
    expect(isCbiStatement('Data;Importo\n15/06/2026;100,00')).toBe(false);
  });
});

describe('parseCbiStatement', () => {
  it('parses movements with sign, value date and merged descriptions', () => {
    const result = parseCbiStatement(CBI_FLOW);
    expect(result.iban).toBe('IT60X0542811101000000123456');
    expect(result.movements).toHaveLength(2);
    expect(result.movements[0]).toMatchObject({
      date: '2026-06-15',
      amount: 1220,
      sign: 'uscita',
    });
    expect(result.movements[0]?.description).toContain('PAGAMENTO FATTURA');
    expect(result.movements[0]?.description).toContain('PULIZIE SPLENDIDE SRL');
    expect(result.movements[1]).toMatchObject({
      date: '2026-06-16',
      amount: 525,
      sign: 'entrata',
    });
  });

  it('warns when the flow carries no iban', () => {
    const flow = CBI_FLOW.replace('IT60X0542811101000000123456', '');
    const result = parseCbiStatement(flow);
    expect(result.iban).toBeUndefined();
    expect(result.warnings).toContain('CBI_IBAN_NOT_FOUND');
  });
});
