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

import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ImuService } from '../imu.service';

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

const MOCK_PROPERTIES = [
  {
    id: 'p1',
    buildingId: 'b1',
    description: 'Alloggio portineria',
    categoria: 'A/10',
    rendita: 1200,
    possessoPct: 100,
    aliquota: 10.6,
    createdAt: new Date('2026-07-01T10:00:00Z'),
    building: { studioId: 'st1' },
  },
  {
    id: 'p2',
    buildingId: 'b1',
    description: 'Negozio piano terra',
    categoria: 'C/1',
    rendita: 500,
    possessoPct: 50,
    aliquota: 9.5,
    createdAt: new Date('2026-07-02T10:00:00Z'),
    building: { studioId: 'st1' },
  },
];

const MOCK_UNITS = [
  {
    id: 'u1',
    number: 'A1',
    millesimi: 600,
    unitCondomini: [{ condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } } }],
  },
  { id: 'u2', number: 'A2', millesimi: 400, unitCondomini: [] },
];

const MOCK_F24 = {
  id: 'f1',
  buildingId: 'b1',
  dueDate: new Date(Date.UTC(2026, 5, 16)),
  state: 'to_download',
  totalAmount: 602.82,
  paidAt: null,
  tracciato: null,
  pdfDocumentId: null,
  createdAt: new Date('2026-07-03T10:00:00Z'),
  building: { name: 'QA Olimpo' },
  lines: [{ codiceTributo: '3918', referenceMonth: 6, referenceYear: 2026, amount: 602.82 }],
  _count: { withholdingDebts: 0 },
};

function createMocks() {
  return {
    pdf: { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) },
    storage: { put: jest.fn(() => Promise.resolve()), delete: jest.fn(() => Promise.resolve()) },
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        commonProperty: {
          findMany: jest.fn(() => Promise.resolve(MOCK_PROPERTIES)),
          findUnique: jest.fn(() => Promise.resolve(MOCK_PROPERTIES[0])),
          create: jest.fn(() => Promise.resolve(MOCK_PROPERTIES[0])),
          update: jest.fn(() => Promise.resolve(MOCK_PROPERTIES[0])),
          delete: jest.fn(() => Promise.resolve({})),
        },
        unit: { findMany: jest.fn(() => Promise.resolve(MOCK_UNITS)) },
        f24Model: {
          create: jest.fn(() => Promise.resolve({ id: 'f1' })),
          findUniqueOrThrow: jest.fn(() => Promise.resolve(MOCK_F24)),
          update: jest.fn(() => Promise.resolve({ ...MOCK_F24, pdfDocumentId: 'doc1', tracciato: 'X' })),
        },
        document: { create: jest.fn(() => Promise.resolve({})) },
      },
    },
  };
}

describe('ImuService', () => {
  let service: ImuService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new ImuService(mocks.prisma as never, mocks.pdf as never, mocks.storage as never);
  });

  describe('list', () => {
    it('returns the properties with computed imu amounts', async () => {
      const result = await service.list('st1', { buildingId: 'b1' });
      expect(result[0]).toEqual(
        expect.objectContaining({ moltiplicatore: 80, base: 100800, annua: 1068.48, acconto: 534.24 }),
      );
      expect(result[1]).toEqual(expect.objectContaining({ moltiplicatore: 55, base: 28875, annua: 137.16 }));
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
      await expect(service.list('st1', { buildingId: 'b1' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('create and update', () => {
    it('normalizes the categoria and trims the description', async () => {
      await service.create('st1', {
        buildingId: 'b1',
        description: ' Alloggio portineria ',
        categoria: 'a/10',
        rendita: 1200,
        possessoPct: 100,
        aliquota: 10.6,
      });
      const created = (mocks.prisma.client.commonProperty.create as jest.Mock).mock.calls[0][0] as {
        data: { description: string; categoria: string };
      };
      expect(created.data.description).toBe('Alloggio portineria');
      expect(created.data.categoria).toBe('A/10');
    });

    it('updates only the provided fields', async () => {
      await service.update('p1', 'st1', { aliquota: 8.6 });
      expect(mocks.prisma.client.commonProperty.update).toHaveBeenCalledWith({
        where: { id: 'p1' },
        data: { aliquota: 8.6 },
      });
    });

    it('rejects properties of another studio', async () => {
      (mocks.prisma.client.commonProperty.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_PROPERTIES[0],
        building: { studioId: 'x' },
      });
      await expect(service.delete('p1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSummary', () => {
    it('totals the properties and sets the installment deadlines', async () => {
      const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
      expect(result.totalBase).toBe(129675);
      expect(result.totalAnnua).toBe(1205.64);
      expect(result.totalAcconto).toBe(602.82);
      expect(result.totalSaldo).toBe(602.82);
      expect(result.accontoDueDate).toBe('2026-06-16');
      expect(result.saldoDueDate).toBe('2026-12-16');
    });

    it('splits the yearly imu over the units by millesimi', async () => {
      const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
      expect(result.unitShares[0]).toEqual(
        expect.objectContaining({ unitNumber: 'A1', condominoName: 'Mario Rossi', quotaAnnua: 723.38 }),
      );
      expect(result.unitShares[1]).toEqual(
        expect.objectContaining({ unitNumber: 'A2', condominoName: '', quotaAnnua: 482.26 }),
      );
    });

    it('normalizes the split on the real millesimi total of the building', async () => {
      (mocks.prisma.client.unit.findMany as jest.Mock).mockResolvedValueOnce([
        { ...MOCK_UNITS[0], millesimi: 600 },
        { ...MOCK_UNITS[1], millesimi: 600 },
      ]);
      const result = await service.getSummary('st1', { buildingId: 'b1', year: 2026 });
      expect(result.unitShares[0]?.quotaAnnua).toBe(602.82);
      expect(result.unitShares[1]?.quotaAnnua).toBe(602.82);
    });
  });

  describe('generateF24', () => {
    it('creates the acconto f24 with the 3918 line due june 16', async () => {
      const result = await service.generateF24('st1', 'u1', { buildingId: 'b1', year: 2026, rata: 'acconto' });
      const created = (mocks.prisma.client.f24Model.create as jest.Mock).mock.calls[0][0] as {
        data: { dueDate: Date; totalAmount: number; lines: { create: { codiceTributo: string }[] } };
      };
      expect(created.data.dueDate.toISOString().slice(0, 10)).toBe('2026-06-16');
      expect(created.data.totalAmount).toBe(602.82);
      expect(created.data.lines.create).toEqual([
        { codiceTributo: '3918', referenceMonth: 6, referenceYear: 2026, amount: 602.82 },
      ]);
      expect(mocks.storage.put).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.client.document.create).toHaveBeenCalledTimes(1);
      expect(result.pdfDocumentId).toBe('doc1');
    });

    it('creates the saldo f24 due december 16', async () => {
      await service.generateF24('st1', 'u1', { buildingId: 'b1', year: 2026, rata: 'saldo' });
      const created = (mocks.prisma.client.f24Model.create as jest.Mock).mock.calls[0][0] as {
        data: { dueDate: Date; lines: { create: { referenceMonth: number }[] } };
      };
      expect(created.data.dueDate.toISOString().slice(0, 10)).toBe('2026-12-16');
      expect(created.data.lines.create[0]?.referenceMonth).toBe(12);
    });

    it('rejects when no imu is due', async () => {
      (mocks.prisma.client.commonProperty.findMany as jest.Mock).mockResolvedValue([]);
      await expect(service.generateF24('st1', 'u1', { buildingId: 'b1', year: 2026, rata: 'acconto' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
