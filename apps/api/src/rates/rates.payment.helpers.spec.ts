import { postRatePaymentEntry, postRatesEmissionEntry, postLateInterestEntry } from './rates.payment.helpers';
import { ACCOUNT_CODES } from '../accounting/chart-of-accounts';

const ACCOUNTS = [
  { id: 'a-banca', code: ACCOUNT_CODES.banca },
  { id: 'a-crediti', code: ACCOUNT_CODES.creditiCondomini },
  { id: 'a-quote', code: ACCOUNT_CODES.quoteOrdinarie },
  { id: 'a-mora', code: ACCOUNT_CODES.interessiMora },
];

function makeMocks(): {
  prisma: unknown;
  journal: { postEntry: jest.Mock };
} {
  return {
    prisma: {
      client: {
        account: {
          count: jest.fn(() => Promise.resolve(ACCOUNTS.length)),
          findMany: jest.fn(() => Promise.resolve(ACCOUNTS)),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve({ fiscalYearStartMonth: 1 })),
        },
      },
    },
    journal: { postEntry: jest.fn(() => Promise.resolve({})) },
  };
}

const baseRate = {
  id: 'rate-1',
  buildingId: 'b1',
  year: 2026,
  quarter: 'Q2',
  unit: {
    unitCondomini: [{ condomino: { user: { firstName: 'Anna', lastName: 'Bianchi' } } }],
  },
};

describe('postRatePaymentEntry', () => {
  it('posts bank debit against receivables credit with rate source', async () => {
    const mocks = makeMocks();
    await postRatePaymentEntry(mocks.prisma as never, mocks.journal as never, {
      rate: baseRate,
      amount: 875,
      paidDate: new Date('2026-05-17'),
    });
    const args = mocks.journal.postEntry.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(args.sourceType).toBe('rate');
    expect(args.sourceId).toBe('rate-1');
    expect(args.fiscalYear).toBe(2026);
    expect(args.description).toBe('Pagamento rata Q2 2026 - Anna Bianchi');
    expect(args.lines).toEqual([
      { accountId: 'a-banca', debit: 875 },
      { accountId: 'a-crediti', credit: 875 },
    ]);
  });

  it('builds description without owner when unit has no condomini', async () => {
    const mocks = makeMocks();
    await postRatePaymentEntry(mocks.prisma as never, mocks.journal as never, {
      rate: { ...baseRate, unit: { unitCondomini: [] } },
      amount: 100,
      paidDate: new Date('2026-05-17'),
    });
    const args = mocks.journal.postEntry.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(args.description).toBe('Pagamento rata Q2 2026');
  });
});

describe('postRatesEmissionEntry', () => {
  it('posts receivables debit against quote income credit', async () => {
    const mocks = makeMocks();
    await postRatesEmissionEntry(mocks.prisma as never, mocks.journal as never, {
      buildingId: 'b1',
      year: 2026,
      quarter: 'Q2',
      dueDate: new Date('2026-06-30'),
      amount: 5000,
    });
    const args = mocks.journal.postEntry.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(args.description).toBe('Emissione rate Q2 2026');
    expect(args.fiscalYear).toBe(2026);
    expect(args.lines).toEqual([
      { accountId: 'a-crediti', debit: 5000 },
      { accountId: 'a-quote', credit: 5000 },
    ]);
  });
});

describe('postLateInterestEntry', () => {
  it('posts receivables debit against interest income credit', async () => {
    const mocks = makeMocks();
    await postLateInterestEntry(mocks.prisma as never, mocks.journal as never, {
      buildingId: 'b1',
      amount: 12.5,
      date: new Date('2026-05-17'),
    });
    const args = mocks.journal.postEntry.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(args.lines).toEqual([
      { accountId: 'a-crediti', debit: 12.5 },
      { accountId: 'a-mora', credit: 12.5 },
    ]);
  });

  it('skips zero or negative amounts', async () => {
    const mocks = makeMocks();
    await postLateInterestEntry(mocks.prisma as never, mocks.journal as never, {
      buildingId: 'b1',
      amount: 0,
      date: new Date('2026-05-17'),
    });
    expect(mocks.journal.postEntry).not.toHaveBeenCalled();
  });
});
