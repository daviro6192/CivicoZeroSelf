import { NotFoundException } from '@nestjs/common';
import { SuppliersService } from '../suppliers.service';

const MOCK_SUPPLIER = {
  id: 's1',
  company: 'Idraulica Rossi Srl',
  contact: 'Giuseppe Rossi',
  email: 'info@rossi.it',
  phone: '+39 02 9876543',
  piva: '12345678901',
  iban: 'IT60X0542811101000000654321',
  address: 'Via Verdi 8, Milano',
  category: 'idraulica',
  rating: { toNumber: () => 4.5 } as any,
  ratingsCount: 8,
  jobsCompleted: 12,
  isActive: true,
  studioId: 'st1',
  userId: 'u1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

const MOCK_MAINTENANCE = {
  id: 'm1',
  title: 'Riparazione tubatura',
  buildingId: 'b1',
  building: { id: 'b1', name: 'Aurora' },
  supplierId: 's1',
  supplier: { id: 's1', company: 'Idraulica Rossi Srl' },
  category: 'idraulica',
  status: 'in_attesa',
  priority: 'media',
  cost: { toNumber: () => 500 } as any,
  description: null,
  notes: null,
  scheduledDate: null,
  completedDate: null,
  createdAt: new Date('2026-02-01'),
};

const MOCK_TRANSACTION = {
  id: 't1',
  date: new Date('2026-03-15'),
  description: 'Pagamento riparazione',
  amount: { toNumber: () => 500 } as any,
  type: 'uscita',
  category: 'idraulica',
  source: 'conto',
  buildingId: 'b1',
  building: { id: 'b1', name: 'Aurora' },
  supplierId: 's1',
  supplier: { id: 's1', company: 'Idraulica Rossi Srl' },
  condominoId: null,
  maintenanceId: 'm1',
  rateId: null,
  netAmount: null,
  vatRate: null,
  vatAmount: null,
  createdAt: new Date('2026-03-15'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        supplier: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
          findFirst: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
          findMany: jest.fn(() => Promise.resolve([MOCK_SUPPLIER])),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn((args: any) =>
            Promise.resolve({
              ...MOCK_SUPPLIER,
              rating: null,
              ratingsCount: 0,
              jobsCompleted: 0,
              ...args.data,
              createdAt: new Date(),
              updatedAt: new Date(),
            }),
          ),
          update: jest.fn((args: any) => {
            const { buildings, ...rest } = args.data ?? {};
            return Promise.resolve({
              ...MOCK_SUPPLIER,
              ...rest,
              ...(args.include?.buildings ? { buildings: [{ id: 'b1', name: 'Aurora' }] } : {}),
            });
          }),
        },
        building: {
          findFirst: jest.fn(() => Promise.resolve({ id: 'b1' })),
        },
        maintenance: {
          findMany: jest.fn(() => Promise.resolve([MOCK_MAINTENANCE])),
          count: jest.fn(() => Promise.resolve(1)),
          groupBy: jest.fn(() => Promise.resolve([])),
        },
        transaction: {
          findMany: jest.fn(() => Promise.resolve([MOCK_TRANSACTION])),
          count: jest.fn(() => Promise.resolve(1)),
        },
        user: {
          findUnique: jest.fn(() => Promise.resolve(null)),
          create: jest.fn((args: any) =>
            Promise.resolve({ id: 'u-new', role: 'supplier', firstName: 'Luca', lastName: '', ...args.data }),
          ),
        },
        supplierLinkRequest: {
          findFirst: jest.fn(() => Promise.resolve(null)),
          create: jest.fn((args: any) => Promise.resolve({ id: 'lr1', status: 'pending', ...args.data })),
        },
      },
    },
  };
}

jest.mock('../suppliers.notifications', () => ({
  notifySupplierInvite: jest.fn(() => Promise.resolve()),
  notifySupplierRated: jest.fn(() => Promise.resolve()),
}));

const emailQueueMock = { enqueue: jest.fn(() => Promise.resolve('job-1')) };

describe('SuppliersService', () => {
  let service: SuppliersService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    emailQueueMock.enqueue.mockClear();
    service = new SuppliersService(
      mocks.prisma as any,
      emailQueueMock as any,
      {
        assertLimit: jest.fn(() => Promise.resolve()),
      } as any,
    );
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('filters by category', async () => {
      await service.list('st1', { category: 'idraulica' } as any);
      expect(mocks.prisma.client.supplier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ category: 'idraulica' }) }),
      );
    });

    it('filters by search on company name', async () => {
      await service.list('st1', { search: 'Rossi' } as any);
      expect(mocks.prisma.client.supplier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ company: { contains: 'Rossi', mode: 'insensitive' } }),
        }),
      );
    });

    it('filters by buildingId via buildings relation or maintenances', async () => {
      await service.list('st1', { buildingId: 'b1' } as any);
      expect(mocks.prisma.client.supplier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ buildings: { some: { id: 'b1' } } }, { maintenances: { some: { buildingId: 'b1' } } }],
          }),
        }),
      );
    });

    it('always filters by isActive and studioId', async () => {
      await service.list('st1', {});
      expect(mocks.prisma.client.supplier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isActive: true, studioId: 'st1' }),
        }),
      );
    });
  });

  describe('listForCondomino', () => {
    it('returns public dto without iban', async () => {
      const result = await service.listForCondomino('st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).not.toHaveProperty('iban');
      expect(result.data[0]).toHaveProperty('piva');
    });
  });

  describe('getByUserId', () => {
    it('returns supplier matching userId and studioId', async () => {
      const result = await service.getByUserId('u1', 'st1');
      expect(result).toHaveProperty('id', 's1');
      expect(mocks.prisma.client.supplier.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'u1', studioId: 'st1', isActive: true },
        }),
      );
    });

    it('throws NotFoundException when no supplier found', async () => {
      (mocks.prisma.client.supplier.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.getByUserId('unknown', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateByUserId', () => {
    it('updates allowed fields', async () => {
      const result = await service.updateByUserId('u1', 'st1', {
        company: 'New Name Srl',
        phone: '+39 333 444',
      });
      expect(result).toHaveProperty('id');
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 's1' },
          data: { company: 'New Name Srl', phone: '+39 333 444' },
        }),
      );
    });

    it('throws NotFoundException when supplier not found', async () => {
      (mocks.prisma.client.supplier.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.updateByUserId('unknown', 'st1', { company: 'X' })).rejects.toThrow(NotFoundException);
    });

    it('ignores fields not in allowed list', async () => {
      await service.updateByUserId('u1', 'st1', {
        company: 'X',
        iban: 'should-not-pass',
      } as any);
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { company: 'X' },
        }),
      );
    });
  });

  describe('get', () => {
    it('returns supplier detail', async () => {
      const result = await service.get('s1', 'st1');
      expect(result).toHaveProperty('id', 's1');
      expect(result).toHaveProperty('iban');
    });

    it('throws NotFoundException for wrong studio', async () => {
      await expect(service.get('s1', 'other-studio')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when not found', async () => {
      (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('s1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getForCondomino', () => {
    it('returns public dto', async () => {
      const result = await service.getForCondomino('s1', 'st1');
      expect(result).toHaveProperty('piva');
      expect(result).not.toHaveProperty('iban');
    });
  });

  describe('create', () => {
    it('creates supplier with studioId', async () => {
      const dto = {
        company: 'New Srl',
        contact: 'Luca',
        email: 'luca@test.it',
        phone: '333',
        piva: '99988877766',
        category: 'pulizie',
      };
      const result = await service.create('st1', dto as any);
      expect(mocks.prisma.client.supplier.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ studioId: 'st1', company: 'New Srl' }) }),
      );
      expect(result.kind).toBe('supplier');
      expect(result.supplier).toHaveProperty('id');
    });
  });

  describe('update', () => {
    it('updates supplier fields', async () => {
      const result = await service.update('s1', 'st1', { company: 'Updated Srl' } as any);
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 's1' }, data: { company: 'Updated Srl' } }),
      );
      expect(result).toHaveProperty('id');
    });

    it('updates jobsCompleted but ignores computed rating', async () => {
      await service.update('s1', 'st1', { rating: 4.8, jobsCompleted: 15 } as any);
      const updateCall = (mocks.prisma.client.supplier.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data).toEqual({ jobsCompleted: 15 });
      expect(updateCall.data).not.toHaveProperty('rating');
    });

    it('throws NotFoundException for wrong studio', async () => {
      await expect(service.update('s1', 'other', { company: 'X' } as any)).rejects.toThrow(NotFoundException);
    });

    it('updates fiscal fields', async () => {
      await service.update('s1', 'st1', {
        codiceFiscale: '12345678901',
        regimeFiscale: 'RF01',
        ritenutaType: 4,
        codiceDestinatario: 'M5UXCR1',
        pec: 'pec@rossi.it',
        defaultExpenseAccountCode: '5.20',
      } as any);
      const updateCall = (mocks.prisma.client.supplier.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data).toEqual({
        codiceFiscale: '12345678901',
        regimeFiscale: 'RF01',
        ritenutaType: 4,
        codiceDestinatario: 'M5UXCR1',
        pec: 'pec@rossi.it',
        defaultExpenseAccountCode: '5.20',
      });
    });

    it('rejects invalid ritenuta type', async () => {
      await expect(service.update('s1', 'st1', { ritenutaType: 10 } as any)).rejects.toThrow('INVALID_RITENUTA_TYPE');
    });
  });

  describe('delete', () => {
    it('soft deletes supplier', async () => {
      await service.delete('s1', 'st1');
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 's1' }, data: { isActive: false } }),
      );
    });

    it('throws NotFoundException for nonexistent supplier', async () => {
      (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.delete('s1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for inactive supplier', async () => {
      (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_SUPPLIER, isActive: false });
      await expect(service.delete('s1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('linkBuilding', () => {
    it('connects building to supplier', async () => {
      await service.linkBuilding('s1', 'b1', 'st1');
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 's1' }, data: { buildings: { connect: { id: 'b1' } } } }),
      );
    });

    it('throws NotFoundException when building is not in studio', async () => {
      (mocks.prisma.client.building.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.linkBuilding('s1', 'b1', 'st1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for wrong studio supplier', async () => {
      await expect(service.linkBuilding('s1', 'b1', 'other')).rejects.toThrow(NotFoundException);
    });
  });

  describe('unlinkBuilding', () => {
    it('disconnects building from supplier', async () => {
      await service.unlinkBuilding('s1', 'b1', 'st1');
      expect(mocks.prisma.client.supplier.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 's1' }, data: { buildings: { disconnect: { id: 'b1' } } } }),
      );
    });

    it('throws NotFoundException for wrong studio supplier', async () => {
      await expect(service.unlinkBuilding('s1', 'b1', 'other')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getMaintenances', () => {
    it('returns paginated maintenances', async () => {
      const result = await service.getMaintenances('s1', 'st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toHaveProperty('title', 'Riparazione tubatura');
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('throws NotFoundException for nonexistent supplier', async () => {
      (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.getMaintenances('s1', 'st1', {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('getTransactions', () => {
    it('returns paginated transactions', async () => {
      const result = await service.getTransactions('s1', 'st1', {});
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toHaveProperty('description', 'Pagamento riparazione');
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('throws NotFoundException for nonexistent supplier', async () => {
      (mocks.prisma.client.supplier.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.getTransactions('s1', 'st1', {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('getMyPayments', () => {
    it('returns mapped payments for authenticated supplier', async () => {
      (mocks.prisma.client.transaction.findMany as jest.Mock).mockResolvedValue([
        {
          id: 't1',
          date: new Date('2026-03-15T00:00:00Z'),
          amount: 500,
          description: 'Pagamento riparazione',
          building: { name: 'Aurora' },
        },
      ]);
      const result = await service.getMyPayments('u1', 'st1');
      expect(mocks.prisma.client.transaction.findMany).toHaveBeenCalledWith({
        where: { supplierId: 's1', isActive: true },
        include: { building: { select: { name: true } } },
        orderBy: { date: 'desc' },
      });
      expect(result).toMatchObject([
        {
          id: 't1',
          date: '2026-03-15T00:00:00.000Z',
          amount: 500,
          description: 'Pagamento riparazione',
          buildingName: 'Aurora',
        },
      ]);
    });

    it('throws NotFoundException when supplier not found', async () => {
      (mocks.prisma.client.supplier.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.getMyPayments('missing', 'st1')).rejects.toThrow(NotFoundException);
    });
  });
});
