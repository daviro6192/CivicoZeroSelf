jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('../../documents/file-crypto', () => ({
  encryptBuffer: jest.fn((buffer: Buffer) => buffer),
}));

import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { F24Service } from '../f24.service';

const MOCK_BUILDING = {
  id: 'b1',
  studioId: 'st1',
  isActive: true,
  name: 'QA Olimpo',
  address: 'Via Olimpo 1',
  city: 'Milano',
  cap: '20100',
  cf: '97110020155',
  studio: { name: 'Studio Rossi' },
};

const MOCK_DEBTS = [
  {
    id: 'w1',
    supplierId: 's1',
    amount: 200,
    ritenutaType: 20,
    paymentDate: new Date(Date.UTC(2026, 5, 30)),
    invoice: { number: 'RIT-2026-01' },
    supplier: { company: 'Studio Verdi', codiceFiscale: null },
  },
  {
    id: 'w2',
    supplierId: 's2',
    amount: 40,
    ritenutaType: 4,
    paymentDate: new Date(Date.UTC(2026, 6, 10)),
    invoice: { number: 'APP-12' },
    supplier: { company: 'Impresa Blu Srl', codiceFiscale: '01234567890' },
  },
];

const MOCK_F24 = {
  id: 'f1',
  buildingId: 'b1',
  dueDate: new Date(Date.UTC(2026, 7, 16)),
  state: 'to_download',
  totalAmount: 240,
  paidAt: null,
  tracciato: null,
  pdfDocumentId: null,
  createdAt: new Date('2026-07-03T10:00:00Z'),
  building: { name: 'QA Olimpo', studioId: 'st1' },
  lines: [{ codiceTributo: '1040', referenceMonth: 6, referenceYear: 2026, amount: 200 }],
  _count: { withholdingDebts: 2 },
};

function createMocks() {
  const txClient = {
    f24Model: {
      create: jest.fn(() => Promise.resolve({ id: 'f1' })),
      delete: jest.fn(() => Promise.resolve({})),
    },
    withholdingDebt: { updateMany: jest.fn(() => Promise.resolve({ count: 2 })) },
  };
  return {
    txClient,
    config: { get: jest.fn(() => undefined) },
    pdf: { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) },
    storage: { put: jest.fn(() => Promise.resolve()), delete: jest.fn(() => Promise.resolve()) },
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        withholdingDebt: {
          findMany: jest.fn(() => Promise.resolve(MOCK_DEBTS)),
          updateMany: jest.fn(() => Promise.resolve({ count: 2 })),
        },
        document: { create: jest.fn(() => Promise.resolve({})) },
        f24Model: {
          findMany: jest.fn(() => Promise.resolve([MOCK_F24])),
          count: jest.fn(() => Promise.resolve(1)),
          findUnique: jest.fn(() => Promise.resolve(MOCK_F24)),
          findUniqueOrThrow: jest.fn(() => Promise.resolve(MOCK_F24)),
          update: jest.fn(() => Promise.resolve({ ...MOCK_F24, pdfDocumentId: 'doc1', tracciato: 'X' })),
          delete: jest.fn(() => Promise.resolve({})),
        },
        $transaction: jest.fn((fn: (tx: typeof txClient) => Promise<unknown>) => fn(txClient)),
      },
    },
  };
}

describe('F24Service', () => {
  let service: F24Service;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new F24Service(mocks.prisma as never, mocks.config as never, mocks.pdf as never, mocks.storage as never);
  });

  describe('threshold', () => {
    it('defaults to 250 and reads the env override', () => {
      expect(service.threshold()).toBe(250);
      (mocks.config.get as jest.Mock).mockReturnValueOnce('500');
      expect(service.threshold()).toBe(500);
    });
  });

  describe('getPending', () => {
    it('groups pending debts by month with resolved codici tributo', async () => {
      const result = await service.getPending('st1', { buildingId: 'b1' });
      expect(result.totalPending).toBe(240);
      expect(result.thresholdReached).toBe(false);
      expect(result.months).toHaveLength(2);
      expect(result.months[0]?.items[0]?.codiceTributo).toBe('1040');
      expect(result.months[1]?.items[0]?.codiceTributo).toBe('1020');
    });

    it('marks the threshold as reached and uses the natural due date', async () => {
      (mocks.config.get as jest.Mock).mockReturnValue('200');
      const result = await service.getPending('st1', { buildingId: 'b1' });
      expect(result.thresholdReached).toBe(true);
      // latest payment 2026-07-10 -> natural deadline 16/8
      expect(result.nextDueDate).toBe('2026-08-16');
    });

    it('defers the due date to the fixed deadline below threshold', async () => {
      const result = await service.getPending('st1', { buildingId: 'b1' });
      // natural 16/8 -> next fixed deadline 16/12
      expect(result.nextDueDate).toBe('2026-12-16');
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
      await expect(service.getPending('st1', { buildingId: 'b1' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('generate', () => {
    it('creates the f24 with aggregated lines and links the debts', async () => {
      await service.generate('st1', 'u1', { buildingId: 'b1' });
      const created = (mocks.txClient.f24Model.create as jest.Mock).mock.calls[0][0] as {
        data: { totalAmount: number; lines: { create: { codiceTributo: string; amount: number }[] } };
      };
      expect(created.data.totalAmount).toBe(240);
      expect(created.data.lines.create).toEqual([
        { codiceTributo: '1040', referenceMonth: 6, referenceYear: 2026, amount: 200 },
        { codiceTributo: '1020', referenceMonth: 7, referenceYear: 2026, amount: 40 },
      ]);
      expect(mocks.txClient.withholdingDebt.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['w1', 'w2'] } },
        data: { f24Id: 'f1' },
      });
    });

    it('archives the pdf and stores the tracciato after the transaction', async () => {
      const result = await service.generate('st1', 'u1', { buildingId: 'b1' });
      expect(mocks.pdf.generateBuffer).toHaveBeenCalledTimes(1);
      expect(mocks.storage.put).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.client.document.create).toHaveBeenCalledTimes(1);
      const update = (mocks.prisma.client.f24Model.update as jest.Mock).mock.calls[0][0] as {
        data: { tracciato: string };
      };
      expect(update.data.tracciato).toContain('ERARIO');
      expect(result.pdfDocumentId).toBe('doc1');
    });

    it('excludes the selected suppliers', async () => {
      await service.generate('st1', 'u1', { buildingId: 'b1', excludeSupplierIds: ['s2'] });
      const created = (mocks.txClient.f24Model.create as jest.Mock).mock.calls[0][0] as {
        data: { totalAmount: number };
      };
      expect(created.data.totalAmount).toBe(200);
      expect(mocks.txClient.withholdingDebt.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['w1'] } },
        data: { f24Id: 'f1' },
      });
    });

    it('rejects when nothing is pending', async () => {
      (mocks.prisma.client.withholdingDebt.findMany as jest.Mock).mockResolvedValueOnce([]);
      await expect(service.generate('st1', 'u1', { buildingId: 'b1' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTracciato', () => {
    it('returns the stored tracciato with a filename', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_F24,
        building: { name: 'QA Olimpo', studioId: 'st1' },
        tracciato: 'F24;...',
      });
      const result = await service.getTracciato('f1', 'st1');
      expect(result.content).toBe('F24;...');
      expect(result.fileName).toBe('f24-2026-08-16.f24');
    });

    it('rejects when the tracciato is missing', async () => {
      await expect(service.getTracciato('f1', 'st1')).rejects.toThrow('TRACCIATO_NOT_AVAILABLE');
    });
  });

  describe('list and get', () => {
    it('lists f24 of the studio with mapped lines', async () => {
      const result = await service.list('st1', { buildingId: 'b1', page: 1, limit: 20 } as never);
      expect(result.data[0]?.totalAmount).toBe(240);
      expect(result.data[0]?.debtsCount).toBe(2);
      expect(result.data[0]?.hasTracciato).toBe(false);
    });

    it('rejects f24 of another studio', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_F24,
        building: { name: 'X', studioId: 'other' },
      });
      await expect(service.get('f1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('unlinks the debts and deletes a to_download f24', async () => {
      await service.delete('f1', 'st1');
      expect(mocks.txClient.withholdingDebt.updateMany).toHaveBeenCalledWith({
        where: { f24Id: 'f1' },
        data: { f24Id: null },
      });
      expect(mocks.txClient.f24Model.delete).toHaveBeenCalledWith({ where: { id: 'f1' } });
    });

    it('rejects deleting a downloaded f24', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_F24,
        state: 'downloaded',
      });
      await expect(service.delete('f1', 'st1')).rejects.toThrow(ConflictException);
    });
  });
});
