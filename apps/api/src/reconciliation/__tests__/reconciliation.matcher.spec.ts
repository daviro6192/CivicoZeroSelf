import { classifyMovement, textContainsCompany, textContainsNumber } from '../reconciliation.matcher';

const INVOICES = [
  {
    id: 'i1',
    number: '42/2026',
    supplierId: 's1',
    supplierName: 'Pulizie Splendide Srl',
    residual: 1220,
    issueDate: '2026-06-15',
  },
  {
    id: 'i2',
    number: '43/2026',
    supplierId: 's1',
    supplierName: 'Pulizie Splendide Srl',
    residual: 380,
    issueDate: '2026-06-20',
  },
  {
    id: 'i3',
    number: '7',
    supplierId: 's2',
    supplierName: 'Elettricità Bianchi Spa',
    residual: 500,
    issueDate: '2026-06-10',
  },
];

const RATES = [
  { id: 'r1', label: 'Rata Q2 2026 - Unità A1', residual: 525, condominoNames: ['Mario Ferrari'] },
  { id: 'r2', label: 'Rata Q2 2026 - Unità A2', residual: 525, condominoNames: ['Anna Colombo'] },
];

function uscita(amount: number, description: string): Parameters<typeof classifyMovement>[0] {
  return { id: 'm1', amount, sign: 'uscita', description, date: '2026-06-25' };
}

describe('text matchers', () => {
  it('matches company names ignoring legal suffixes and punctuation', () => {
    expect(textContainsCompany('BONIFICO A PULIZIE-SPLENDIDE SRL', 'Pulizie Splendide Srl')).toBe(true);
    expect(textContainsCompany('bonifico generico', 'Pulizie Splendide Srl')).toBe(false);
  });

  it('matches invoice numbers ignoring separators', () => {
    expect(textContainsNumber('SALDO FT 42/2026 GIUGNO', '42/2026')).toBe(true);
    expect(textContainsNumber('SALDO FT 422026', '42/2026')).toBe(true);
    expect(textContainsNumber('SALDO GENERICO', '42/2026')).toBe(false);
  });
});

describe('classifyMovement — uscite', () => {
  it('green: exact amount plus supplier and number in the causale', () => {
    const result = classifyMovement(uscita(1220, 'Pagamento FT 42/2026 Pulizie Splendide'), INVOICES, []);
    expect(result.severity).toBe('green');
    expect(result.proposals[0]?.targets).toEqual([
      { invoiceId: 'i1', amount: 1220, label: 'Fattura 42/2026 - Pulizie Splendide Srl' },
    ]);
  });

  it('yellow: exact amount without any textual match', () => {
    const result = classifyMovement(uscita(500, 'Bonifico generico'), INVOICES, []);
    expect(result.severity).toBe('yellow');
    expect(result.proposals[0]?.targets[0]?.invoiceId).toBe('i3');
  });

  it('yellow: partial payment (acconto) of a matched invoice', () => {
    const result = classifyMovement(uscita(600, 'Acconto FT 42/2026 Pulizie Splendide'), INVOICES, []);
    expect(result.severity).toBe('yellow');
    expect(result.proposals[0]?.targets[0]).toMatchObject({ invoiceId: 'i1', amount: 600 });
  });

  it('yellow: multiple invoices of the same supplier summing to the movement', () => {
    const result = classifyMovement(uscita(1600, 'Saldo Pulizie Splendide giugno'), INVOICES, []);
    expect(result.severity).toBe('yellow');
    const combo = result.proposals.find((p) => p.targets.length === 2);
    expect(combo?.targets.map((t) => t.invoiceId).sort()).toEqual(['i1', 'i2']);
    expect(combo?.targets.reduce((sum, t) => sum + t.amount, 0)).toBe(1600);
  });

  it('red: no documentary counterpart (bank fees)', () => {
    const result = classifyMovement(uscita(5.5, 'Canone tenuta conto'), INVOICES, []);
    expect(result.severity).toBe('red');
    expect(result.proposals).toHaveLength(0);
  });

  it('yellow when two invoices are equally plausible (ambiguous)', () => {
    const twins = [
      { ...INVOICES[0]!, id: 'a', number: '10/2026' },
      { ...INVOICES[0]!, id: 'b', number: '11/2026' },
    ];
    const result = classifyMovement(uscita(1220, 'Bonifico Pulizie Splendide'), twins, []);
    expect(result.severity).toBe('yellow');
    expect(result.proposals.length).toBeGreaterThanOrEqual(2);
  });
});

describe('classifyMovement — entrate', () => {
  it('green: exact rate amount with condomino name in the causale', () => {
    const result = classifyMovement(
      { id: 'm2', amount: 525, sign: 'entrata', description: 'Bonifico Mario Ferrari rata Q2', date: '2026-06-25' },
      [],
      RATES,
    );
    expect(result.severity).toBe('green');
    expect(result.proposals[0]?.targets[0]?.rateId).toBe('r1');
  });

  it('yellow: exact amount but two open rates match (ambiguous)', () => {
    const result = classifyMovement(
      { id: 'm2', amount: 525, sign: 'entrata', description: 'Bonifico rata', date: '2026-06-25' },
      [],
      RATES,
    );
    expect(result.severity).toBe('yellow');
  });

  it('red: no open rate matches the amount', () => {
    const result = classifyMovement(
      { id: 'm2', amount: 9999, sign: 'entrata', description: 'Bonifico', date: '2026-06-25' },
      [],
      RATES,
    );
    expect(result.severity).toBe('red');
  });
});
