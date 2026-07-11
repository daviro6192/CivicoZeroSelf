import { NotFoundException } from '@nestjs/common';
import { CuService } from '../cu.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true, name: 'QA Olimpo', cf: '97110020155' };

const MOCK_DEBTS = [
  {
    id: 'w1',
    supplierId: 's1',
    amount: 200,
    invoice: { imponibile: 1000, amount: 1220, iva: 220 },
  },
  {
    id: 'w2',
    supplierId: 's1',
    amount: 100,
    invoice: { imponibile: 500, amount: 610, iva: 110 },
  },
  {
    id: 'w3',
    supplierId: 's2',
    amount: 40,
    invoice: { imponibile: null, amount: 1220, iva: 220 },
  },
];

const MOCK_CU_ROWS = [
  {
    id: 'cu1',
    supplierId: 's1',
    year: 2026,
    grossAmount: 1500,
    withholdingAmount: 300,
    sentAt: null,
    sentTo: null,
    supplier: { company: 'Studio Verdi', piva: '99887766554', codiceFiscale: null, email: 'v@example.com' },
  },
];

function createMocks() {
  const txClient = {
    cuCertification: {
      deleteMany: jest.fn(() => Promise.resolve({ count: 0 })),
      upsert: jest.fn(() => Promise.resolve({})),
    },
  };
  return {
    txClient,
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        withholdingDebt: { findMany: jest.fn(() => Promise.resolve(MOCK_DEBTS)) },
        supplier: { findMany: jest.fn(() => Promise.resolve([{ id: 's3' }])) },
        cuCertification: {
          findMany: jest.fn(() => Promise.resolve(MOCK_CU_ROWS)),
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        $transaction: jest.fn((fn: (tx: typeof txClient) => Promise<unknown>) => fn(txClient)),
      },
    },
  };
}

describe('CuService', () => {
  let service: CuService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CuService(mocks.prisma as never);
  });

  describe('generate', () => {
    it('aggregates gross and withholding per supplier, deriving gross from amount minus iva when needed', async () => {
      await service.generate('st1', { buildingId: 'b1', year: 2026 });
      const upserts = (mocks.txClient.cuCertification.upsert as jest.Mock).mock.calls.map(
        (call) =>
          (call as [{ create: { supplierId: string; grossAmount: number; withholdingAmount: number } }])[0].create,
      );
      expect(upserts).toContainEqual(
        expect.objectContaining({ supplierId: 's1', grossAmount: 1500, withholdingAmount: 300 }),
      );
      expect(upserts).toContainEqual(
        expect.objectContaining({ supplierId: 's2', grossAmount: 1000, withholdingAmount: 40 }),
      );
    });

    it('creates zero certifications for active withholding suppliers without debts', async () => {
      await service.generate('st1', { buildingId: 'b1', year: 2026 });
      const upserts = (mocks.txClient.cuCertification.upsert as jest.Mock).mock.calls.map(
        (call) => (call as [{ create: { supplierId: string; grossAmount: number } }])[0].create,
      );
      expect(upserts).toContainEqual(
        expect.objectContaining({ supplierId: 's3', grossAmount: 0, withholdingAmount: 0 }),
      );
    });

    it('removes stale certifications of suppliers no longer involved', async () => {
      await service.generate('st1', { buildingId: 'b1', year: 2026 });
      const del = (mocks.txClient.cuCertification.deleteMany as jest.Mock).mock.calls[0][0] as {
        where: { supplierId: { notIn: string[] } };
      };
      expect(del.where.supplierId.notIn.sort()).toEqual(['s1', 's2', 's3']);
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
      await expect(service.generate('st1', { buildingId: 'b1', year: 2026 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('list and export', () => {
    it('maps supplier data on the certifications', async () => {
      const rows = await service.list('st1', { buildingId: 'b1', year: 2026 });
      expect(rows[0]).toEqual(
        expect.objectContaining({ supplierName: 'Studio Verdi', grossAmount: 1500, withholdingAmount: 300 }),
      );
    });

    it('builds the .cu export with the building header', async () => {
      const result = await service.getExport('st1', { buildingId: 'b1', year: 2026 });
      expect(result.fileName).toBe('cu-2026.cu');
      expect(result.content).toContain('CU;2026;97110020155;QA OLIMPO');
      expect(result.content).toContain('PERCIPIENTE;99887766554;STUDIO VERDI;1500.00;300.00');
    });
  });

  describe('getPdfData', () => {
    it('rejects certifications of another studio', async () => {
      (mocks.prisma.client.cuCertification.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_CU_ROWS[0],
        building: { name: 'X', cf: null, studioId: 'other', studio: { name: 'S' } },
      });
      await expect(service.getPdfData('cu1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });
});
