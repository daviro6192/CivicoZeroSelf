import { QuadroAcService } from '../quadro-ac.service';

function invoice(over: Record<string, unknown>): Record<string, unknown> {
  return {
    amount: 300,
    supplierId: 's1',
    buildingId: 'b1',
    building: { name: 'QA Olimpo' },
    supplier: {
      company: 'Pulizie Splendide',
      piva: '01234567890',
      codiceFiscale: null,
      ritenutaType: 0,
      defaultExpenseAccountCode: '5.10',
    },
    ...over,
  };
}

function createMocks(invoices: Record<string, unknown>[]) {
  return {
    prisma: {
      client: {
        invoice: { findMany: jest.fn(() => Promise.resolve(invoices)) },
      },
    },
  };
}

describe('QuadroAcService', () => {
  it('aggregates paid invoices per building and supplier above the threshold', async () => {
    const mocks = createMocks([
      invoice({}),
      invoice({}),
      invoice({
        supplierId: 's2',
        amount: 100,
        supplier: {
          company: 'Piccolo',
          piva: '1',
          codiceFiscale: null,
          ritenutaType: 0,
          defaultExpenseAccountCode: null,
        },
      }),
    ]);
    const service = new QuadroAcService(mocks.prisma as never);
    const report = await service.getReport('st1', { year: 2026 });
    expect(report.threshold).toBe(258.23);
    expect(report.buildings).toHaveLength(1);
    expect(report.buildings[0]?.rows).toEqual([expect.objectContaining({ supplierId: 's1', total: 600 })]);
  });

  it('excludes utility suppliers and withholding subjects', async () => {
    const mocks = createMocks([
      invoice({
        supplierId: 's3',
        amount: 5000,
        supplier: {
          company: 'Enel',
          piva: '2',
          codiceFiscale: null,
          ritenutaType: 0,
          defaultExpenseAccountCode: '5.01',
        },
      }),
      invoice({
        supplierId: 's4',
        amount: 5000,
        supplier: {
          company: 'Studio Verdi',
          piva: '3',
          codiceFiscale: null,
          ritenutaType: 20,
          defaultExpenseAccountCode: '5.20',
        },
      }),
    ]);
    const service = new QuadroAcService(mocks.prisma as never);
    const report = await service.getReport('st1', { year: 2026 });
    expect(report.buildings).toHaveLength(0);
  });

  it('queries only invoices paid within the calendar year', async () => {
    const mocks = createMocks([]);
    const service = new QuadroAcService(mocks.prisma as never);
    await service.getReport('st1', { year: 2026 });
    const where = (mocks.prisma.client.invoice.findMany as jest.Mock).mock.calls[0][0] as {
      where: { paidAt: { gte: Date; lt: Date }; building: { studioId: string } };
    };
    expect(where.where.paidAt.gte).toEqual(new Date(Date.UTC(2026, 0, 1)));
    expect(where.where.paidAt.lt).toEqual(new Date(Date.UTC(2027, 0, 1)));
    expect(where.where.building.studioId).toBe('st1');
  });
});
