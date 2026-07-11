import { NotFoundException } from '@nestjs/common';
import { CondominialIncomeService, toLetterData } from '../condominial-income.service';

const MOCK_BUILDING = {
  id: 'b1',
  studioId: 'st1',
  isActive: true,
  name: 'QA Olimpo',
  cf: '97110020155',
  studio: { name: 'Studio Rossi' },
};

const MOCK_UNITS = [
  {
    id: 'u1',
    number: 'A1',
    millesimi: 600,
    unitCondomini: [
      {
        condomino: {
          codiceFiscale: 'RSSMRA80A01H501U',
          user: { firstName: 'Mario', lastName: 'Rossi', email: 'mario@example.com' },
        },
      },
    ],
  },
  { id: 'u2', number: 'A2', millesimi: 400, unitCondomini: [] },
];

function createMocks() {
  return {
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        journalLine: { aggregate: jest.fn(() => Promise.resolve({ _sum: { debit: 0, credit: 1200 } })) },
        unit: { findMany: jest.fn(() => Promise.resolve(MOCK_UNITS)) },
      },
    },
  };
}

describe('CondominialIncomeService', () => {
  let service: CondominialIncomeService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CondominialIncomeService(mocks.prisma as never);
  });

  it('totals the year income from the ledger account and splits by millesimi', async () => {
    const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
    expect(result.accountCode).toBe('4.20');
    expect(result.totalIncome).toBe(1200);
    expect(result.exemptionThreshold).toBe(25.82);
    expect(result.shares[0]).toEqual(
      expect.objectContaining({ unitNumber: 'A1', condominoName: 'Mario Rossi', quota: 720, taxable: true }),
    );
    expect(result.shares[1]).toEqual(expect.objectContaining({ unitNumber: 'A2', condominoName: '', quota: 480 }));
    const aggregate = (mocks.prisma.client.journalLine.aggregate as jest.Mock).mock.calls[0][0] as {
      where: { account: { code: string }; journalEntry: { date: { gte: Date; lt: Date } } };
    };
    expect(aggregate.where.account.code).toBe('4.20');
    expect(aggregate.where.journalEntry.date.gte.toISOString().slice(0, 10)).toBe('2026-01-01');
    expect(aggregate.where.journalEntry.date.lt.toISOString().slice(0, 10)).toBe('2027-01-01');
  });

  it('normalizes the split on the real millesimi total of the building', async () => {
    (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([
      { ...MOCK_UNITS[0], millesimi: 600 },
      { ...MOCK_UNITS[1], millesimi: 900 },
    ]);
    const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
    expect(result.shares[0]?.quota).toBe(480);
    expect(result.shares[1]?.quota).toBe(720);
  });

  it('flags shares below the exemption threshold as not taxable', async () => {
    (mocks.prisma.client.journalLine.aggregate as jest.Mock).mockResolvedValueOnce({
      _sum: { debit: 0, credit: 40 },
    });
    const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
    expect(result.shares[0]).toEqual(expect.objectContaining({ quota: 24, taxable: false }));
  });

  it('does not expose the condomino email in the summary shares', async () => {
    const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
    expect(result.shares[0]).not.toHaveProperty('email');
    expect(result.shares[0]?.hasEmail).toBe(true);
    expect(result.shares[1]?.hasEmail).toBe(false);
  });

  it('exposes the email in the letter context and maps the letter data', async () => {
    const context = await service.getLetterContext('st1', { buildingId: 'b1', year: 2026 });
    expect(context.rows[0]?.email).toBe('mario@example.com');
    const letter = toLetterData(context, context.rows[0] as never, 2026);
    expect(letter).toEqual(
      expect.objectContaining({
        buildingName: 'QA Olimpo',
        condominoName: 'Mario Rossi',
        totalIncome: 1200,
        quota: 720,
        threshold: 25.82,
      }),
    );
  });

  it('rejects buildings of another studio', async () => {
    mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
    await expect(service.getSummary('st1', { buildingId: 'b1', year: 2026 })).rejects.toThrow(NotFoundException);
  });
});
