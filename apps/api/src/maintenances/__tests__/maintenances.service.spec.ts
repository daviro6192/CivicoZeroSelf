jest.mock('../../email/templates/render', () => ({
  renderSimpleNotification: jest.fn(() => Promise.resolve('<p>html</p>')),
}));

import { NotFoundException, ConflictException } from '@nestjs/common';
import { MaintenancesService } from '../maintenances.service';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';
const MAINT_ID = 'm1';
const SUPPLIER_ID = 'sup1';

function makeMaint(overrides: Record<string, unknown> = {}) {
  return {
    id: MAINT_ID,
    title: 'Riparazione caldaia',
    category: 'idraulica',
    status: 'in_attesa',
    priority: 'alta',
    cost: { toNumber: (): number => 1200 },
    description: null,
    notes: null,
    scheduledDate: new Date('2026-04-15'),
    completedDate: null,
    buildingId: BUILDING_ID,
    supplierId: SUPPLIER_ID,
    createdAt: new Date('2026-04-01'),
    updatedAt: new Date('2026-04-01'),
    building: { name: 'Aurora', studioId: STUDIO_ID },
    supplier: { company: 'Idraulica Rapida' },
    ...overrides,
  };
}

const ADMIN = { id: 'u1', role: 'admin', studioId: STUDIO_ID, sessionId: 's1', email: 'a@x.it' };
const CONDOMINO = { id: 'u2', role: 'condomino', studioId: null, sessionId: 's2', email: 'c@x.it' };

function createMocks() {
  const mockMaint = makeMaint();
  return {
    prisma: {
      client: {
        maintenance: {
          findMany: jest.fn(() => Promise.resolve([mockMaint])),
          findUnique: jest.fn(() => Promise.resolve(mockMaint)),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn((args: { data: Record<string, unknown> }) =>
            Promise.resolve(makeMaint({ ...args.data, id: 'new-id' })),
          ),
          update: jest.fn((args: { data: Record<string, unknown> }) => Promise.resolve(makeMaint(args.data))),
          delete: jest.fn(() => Promise.resolve(mockMaint)),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve({ studioId: STUDIO_ID })),
        },
        supplier: {
          findUnique: jest.fn(() => Promise.resolve({ studioId: STUDIO_ID, isActive: true })),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        condomino: {
          findMany: jest.fn((args: { where?: { userId?: string } }) => {
            // resolveOwnCondomino queries by userId; the notification broadcast queries by buildingId
            if (args?.where?.userId) {
              return Promise.resolve([{ id: 'c1', userId: 'u2', buildingId: BUILDING_ID }]);
            }
            return Promise.resolve([]);
          }),
        },
        user: {
          findFirst: jest.fn(() => Promise.resolve({ email: 'admin@test.it' })),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn({})),
      },
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('MaintenancesService', () => {
  let service: MaintenancesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new MaintenancesService(
      mocks.prisma as never,
      mocks.emailQueue as never,
      {
        assertLimit: jest.fn(() => Promise.resolve()),
      } as never,
    );
  });

  it('lists maintenances scoped to studio', async () => {
    const result = await service.list(ADMIN as never, {});
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.cost).toBe(1200);
    expect(result.data[0]?.supplierName).toBe('Idraulica Rapida');
  });

  it('filters by status and priority', async () => {
    await service.list(ADMIN as never, { status: 'in_corso', priority: 'alta' } as never);
    expect(mocks.prisma.client.maintenance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'in_corso', priority: 'alta' }),
      }),
    );
  });

  it('returns maintenances for condomino scoped to building', async () => {
    await service.list(CONDOMINO as never, {});
    expect(mocks.prisma.client.maintenance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ buildingId: { in: [BUILDING_ID] } }),
      }),
    );
  });

  it('returns empty for condomino without record', async () => {
    (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
    await service.list(CONDOMINO as never, {});
    expect(mocks.prisma.client.maintenance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ buildingId: { in: [] } }),
      }),
    );
  });

  it('rejects get from other studio', async () => {
    const otherAdmin = { ...ADMIN, studioId: 'other' };
    await expect(service.get(MAINT_ID, otherAdmin as never)).rejects.toThrow(NotFoundException);
  });

  it('allows get for condomino on own building', async () => {
    const result = await service.get(MAINT_ID, CONDOMINO as never);
    expect(result.id).toBe(MAINT_ID);
  });

  it('rejects get for condomino on other building', async () => {
    (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([
      { id: 'c1', userId: 'u2', buildingId: 'other-building' },
    ]);
    await expect(service.get(MAINT_ID, CONDOMINO as never)).rejects.toThrow(NotFoundException);
  });

  it('returns maintenance for admin', async () => {
    const result = await service.get(MAINT_ID, ADMIN as never);
    expect(result.id).toBe(MAINT_ID);
    expect(result.cost).toBe(1200);
  });

  it('throws when not found', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(service.get('missing', ADMIN as never)).rejects.toThrow(NotFoundException);
  });

  it('creates a maintenance', async () => {
    const dto = {
      title: 'Riparazione ascensore',
      buildingId: BUILDING_ID,
      supplierId: SUPPLIER_ID,
      category: 'ascensore' as const,
      priority: 'alta' as const,
      cost: 2000,
      description: 'Guasto ascensore piano 3',
    };
    const result = await service.create(ADMIN as never, dto);
    expect(mocks.prisma.client.maintenance.create).toHaveBeenCalled();
    expect(result.title).toBe('Riparazione ascensore');
  });

  it('rejects create when building not owned', async () => {
    (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ studioId: 'other' });
    const dto = {
      title: 'Test',
      buildingId: BUILDING_ID,
      category: 'idraulica' as const,
      priority: 'media' as const,
    };
    await expect(service.create(ADMIN as never, dto)).rejects.toThrow(NotFoundException);
  });

  it('updates maintenance fields', async () => {
    const result = await service.update(MAINT_ID, ADMIN as never, { title: 'Nuovo titolo' });
    expect(mocks.prisma.client.maintenance.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ title: 'Nuovo titolo' }),
      }),
    );
    expect(result).toBeDefined();
  });

  it('allows valid status transition', async () => {
    await service.update(MAINT_ID, ADMIN as never, { status: 'programmata' as never });
    expect(mocks.prisma.client.maintenance.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'programmata' }),
      }),
    );
  });

  it('rejects invalid status transition', async () => {
    await expect(service.update(MAINT_ID, ADMIN as never, { status: 'completato' as never })).rejects.toThrow(
      ConflictException,
    );
  });

  it('auto-sets completedDate when transitioning to completato', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(makeMaint({ status: 'in_corso' }));
    await service.update(MAINT_ID, ADMIN as never, { status: 'completato' as never });
    expect(mocks.prisma.client.maintenance.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'completato',
          completedDate: expect.any(Date),
        }),
      }),
    );
  });

  it('auto-sets scheduledDate when transitioning to programmata without prior date', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(
      makeMaint({ status: 'in_attesa', scheduledDate: null }),
    );
    await service.update(MAINT_ID, ADMIN as never, { status: 'programmata' as never });
    expect(mocks.prisma.client.maintenance.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'programmata',
          scheduledDate: expect.any(Date),
        }),
      }),
    );
  });

  it('preserves explicit scheduledDate when transitioning to programmata', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(
      makeMaint({ status: 'in_attesa', scheduledDate: null }),
    );
    const future = '2026-06-01';
    await service.update(MAINT_ID, ADMIN as never, {
      status: 'programmata' as never,
      scheduledDate: future as never,
    });
    const call = (mocks.prisma.client.maintenance.update as jest.Mock).mock.calls[0]?.[0] as {
      data: { scheduledDate: Date };
    };
    expect(call.data.scheduledDate.toISOString().startsWith(future)).toBe(true);
  });

  it('rejects update with completedDate in the future', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(makeMaint({ status: 'in_corso' }));
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await expect(
      service.update(MAINT_ID, ADMIN as never, {
        status: 'completato' as never,
        completedDate: tomorrow.toISOString().split('T')[0] as never,
      }),
    ).rejects.toThrow('COMPLETION_DATE_FUTURE');
  });

  it('auto-sets startedAt when transitioning to in_corso without prior date', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(
      makeMaint({ status: 'in_attesa', startedAt: null }),
    );
    await service.update(MAINT_ID, ADMIN as never, { status: 'in_corso' as never });
    expect(mocks.prisma.client.maintenance.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'in_corso',
          startedAt: expect.any(Date),
        }),
      }),
    );
  });

  it('broadcasts to condomini and updates lastNotifiedStatus on transition to programmata', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(
      makeMaint({ status: 'in_attesa', lastNotifiedStatus: null }),
    );
    (mocks.prisma.client.maintenance.update as jest.Mock).mockResolvedValueOnce(
      makeMaint({ status: 'programmata', lastNotifiedStatus: null }),
    );
    (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValueOnce([
      { user: { email: 'a@x.it', isActive: true } },
      { user: { email: 'b@x.it', isActive: true } },
    ]);
    await service.update(MAINT_ID, ADMIN as never, { status: 'programmata' as never });
    expect(mocks.emailQueue.enqueue).toHaveBeenCalledTimes(2);
    expect(mocks.prisma.client.maintenance.update).toHaveBeenLastCalledWith({
      where: { id: MAINT_ID },
      data: { lastNotifiedStatus: 'programmata' },
    });
  });

  describe('createBulk', () => {
    it('creates all maintenances when items are valid', async () => {
      (mocks.prisma.client.supplier.findMany as jest.Mock).mockResolvedValueOnce([{ id: SUPPLIER_ID }]);
      const txMock = {
        maintenance: {
          create: jest.fn(() => Promise.resolve({})),
        },
      };
      (mocks.prisma.client.$transaction as jest.Mock).mockImplementationOnce(async (fn: (tx: unknown) => unknown) =>
        fn(txMock),
      );
      const result = await service.createBulk(ADMIN as never, {
        buildingId: BUILDING_ID,
        items: [
          { title: 'Riparazione caldaia', category: 'idraulica', supplierId: SUPPLIER_ID } as never,
          { title: 'Pulizia tetto', category: 'edilizia' } as never,
        ],
      });
      expect(result.created).toBe(2);
      expect(result.errors).toEqual([]);
      expect(txMock.maintenance.create).toHaveBeenCalledTimes(2);
    });

    it('returns errors and skips creation when items are invalid', async () => {
      (mocks.prisma.client.supplier.findMany as jest.Mock).mockResolvedValueOnce([]);
      const result = await service.createBulk(ADMIN as never, {
        buildingId: BUILDING_ID,
        items: [
          { title: 'X', category: 'idraulica' } as never,
          { title: 'Lavoro valido', category: 'idraulica', supplierId: 'non-existent' } as never,
        ],
      });
      expect(result.created).toBe(0);
      expect(result.errors).toHaveLength(2);
      expect(result.errors[0]?.rowIndex).toBe(0);
      expect(result.errors[1]?.rowIndex).toBe(1);
    });
  });

  it('skips condomini broadcast when status equals lastNotifiedStatus (idempotent)', async () => {
    (mocks.prisma.client.maintenance.findUnique as jest.Mock).mockResolvedValue(
      makeMaint({ status: 'programmata', lastNotifiedStatus: 'programmata' }),
    );
    (mocks.prisma.client.maintenance.update as jest.Mock).mockResolvedValueOnce(
      makeMaint({ status: 'programmata', lastNotifiedStatus: 'programmata' }),
    );
    await service.update(MAINT_ID, ADMIN as never, { status: 'programmata' as never });
    expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
  });

  it('deletes a maintenance', async () => {
    await service.delete(MAINT_ID, ADMIN as never);
    expect(mocks.prisma.client.maintenance.delete).toHaveBeenCalledWith({ where: { id: MAINT_ID } });
  });

  it('rejects delete from other studio', async () => {
    const otherAdmin = { ...ADMIN, studioId: 'other' };
    await expect(service.delete(MAINT_ID, otherAdmin as never)).rejects.toThrow(NotFoundException);
  });
});
