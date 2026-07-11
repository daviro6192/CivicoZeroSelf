import { computeBalanceProposal, computeBulkBalanceProposals } from '../balance-proposal.helpers';

function createPrismaMock(consuntivo: unknown = null, supplierCompany: string | null = null): { client: any } {
  return {
    client: {
      balanceSheet: {
        findUnique: jest.fn(() => Promise.resolve(consuntivo)),
      },
      supplier: {
        findUnique: jest.fn(() => Promise.resolve(supplierCompany ? { company: supplierCompany } : null)),
      },
    },
  };
}

describe('computeBalanceProposal', () => {
  it('returns undefined for entrata transactions', async () => {
    const prisma = createPrismaMock();
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: 'pulizie',
      amount: 100,
      type: 'entrata',
    });
    expect(result).toBeUndefined();
  });

  it('returns undefined when category is empty', async () => {
    const prisma = createPrismaMock();
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: '   ',
      amount: 100,
      type: 'uscita',
    });
    expect(result).toBeUndefined();
  });

  it('returns proposal with no existingAmount when no consuntivo exists', async () => {
    const prisma = createPrismaMock(null, 'Pulizie Bianchi');
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: 'pulizie',
      amount: 250,
      supplierId: 's1',
      type: 'uscita',
    });
    expect(result).toEqual({
      buildingId: 'b1',
      year: 2026,
      category: 'pulizie',
      amount: 250,
      supplierId: 's1',
      supplierName: 'Pulizie Bianchi',
      existingAmount: undefined,
    });
  });

  it('returns existingAmount when matching line is present', async () => {
    const prisma = createPrismaMock({
      lockedAt: null,
      lines: [
        { category: 'pulizie', amount: 500, supplierId: 's1', supplier: { id: 's1', company: 'Pulizie Bianchi' } },
      ],
    });
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: 'pulizie',
      amount: 250,
      supplierId: 's1',
      type: 'uscita',
    });
    expect(result?.existingAmount).toBe(500);
    expect(result?.supplierName).toBe('Pulizie Bianchi');
  });

  it('matches existing line case-insensitively', async () => {
    const prisma = createPrismaMock({
      lockedAt: null,
      lines: [{ category: 'Pulizie', amount: 4500, supplierId: null, supplier: null }],
    });
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: 'pulizie',
      amount: 1,
      type: 'uscita',
    });
    expect(result?.existingAmount).toBe(4500);
  });

  it('returns undefined when consuntivo is locked', async () => {
    const prisma = createPrismaMock({ lockedAt: new Date('2026-01-01'), lines: [] });
    const result = await computeBalanceProposal(prisma as any, {
      buildingId: 'b1',
      date: new Date('2026-05-15'),
      category: 'pulizie',
      amount: 100,
      type: 'uscita',
    });
    expect(result).toBeUndefined();
  });
});

describe('computeBulkBalanceProposals', () => {
  it('aggregates amounts by category and supplier', async () => {
    const prisma = createPrismaMock(null, 'Acme');
    const result = await computeBulkBalanceProposals(prisma as any, 'b1', [
      {
        buildingId: 'b1',
        date: new Date('2026-05-15'),
        category: 'luce',
        amount: 100,
        supplierId: 's1',
        type: 'uscita',
      },
      {
        buildingId: 'b1',
        date: new Date('2026-05-20'),
        category: 'luce',
        amount: 200,
        supplierId: 's1',
        type: 'uscita',
      },
      {
        buildingId: 'b1',
        date: new Date('2026-05-22'),
        category: 'luce',
        amount: 50,
        supplierId: 's2',
        type: 'uscita',
      },
    ]);
    expect(result).toHaveLength(2);
    const s1 = result.find((p) => p.supplierId === 's1');
    const s2 = result.find((p) => p.supplierId === 's2');
    expect(s1?.amount).toBe(300);
    expect(s2?.amount).toBe(50);
  });

  it('skips entrata items', async () => {
    const prisma = createPrismaMock();
    const result = await computeBulkBalanceProposals(prisma as any, 'b1', [
      { buildingId: 'b1', date: new Date('2026-05-15'), category: 'rate', amount: 100, type: 'entrata' },
    ]);
    expect(result).toEqual([]);
  });

  it('skips items with empty category', async () => {
    const prisma = createPrismaMock();
    const result = await computeBulkBalanceProposals(prisma as any, 'b1', [
      { buildingId: 'b1', date: new Date('2026-05-15'), category: '', amount: 100, type: 'uscita' },
    ]);
    expect(result).toEqual([]);
  });

  it('skips proposals for locked consuntivo', async () => {
    const prisma = createPrismaMock({ lockedAt: new Date('2026-01-01'), lines: [] });
    const result = await computeBulkBalanceProposals(prisma as any, 'b1', [
      { buildingId: 'b1', date: new Date('2026-05-15'), category: 'luce', amount: 100, type: 'uscita' },
    ]);
    expect(result).toEqual([]);
  });
});
