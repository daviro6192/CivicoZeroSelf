import { ForbiddenException } from '@nestjs/common';
import { AgendaService } from '../agenda.service';

const STUDIO_ID = 'st1';
const USER_ID = 'u1';
const CONDOMINO_ID = 'c1';
const BUILDING_ID = 'b1';

const mockRateItem = {
  id: 'rate-r1',
  title: 'Rata Q1 2026 - Mario Rossi',
  type: 'rate',
  priority: 'alta',
  dueDate: new Date('2026-03-31'),
  status: 'in_progress',
  module: 'Finanze',
  linkedId: 'r1',
  buildingId: BUILDING_ID,
  buildingName: 'Aurora',
  studioId: STUDIO_ID,
  condominoId: CONDOMINO_ID,
};

const mockTicketItem = {
  id: 'ticket-t1',
  title: 'Perdita acqua',
  type: 'ticket',
  priority: 'media',
  dueDate: new Date('2026-04-02'),
  status: 'pending',
  module: 'Ticket',
  linkedId: 't1',
  buildingId: BUILDING_ID,
  buildingName: 'Aurora',
  studioId: STUDIO_ID,
  condominoId: CONDOMINO_ID,
};

const mockAssemblyItem = {
  id: 'assembly-a1',
  title: 'Assemblea straordinaria',
  type: 'assembly',
  priority: 'media',
  dueDate: new Date('2026-04-15'),
  status: 'scheduled',
  module: 'Assemblee',
  linkedId: 'a1',
  buildingId: BUILDING_ID,
  buildingName: 'Aurora',
  studioId: STUDIO_ID,
  condominoId: null,
};

const mockMaintenanceItem = {
  id: 'maintenance-m1',
  title: 'Manutenzione ascensore',
  type: 'maintenance',
  priority: 'bassa',
  dueDate: new Date('2026-04-20'),
  status: 'scheduled',
  module: 'Manutenzioni',
  linkedId: 'm1',
  buildingId: BUILDING_ID,
  buildingName: 'Aurora',
  studioId: STUDIO_ID,
  condominoId: null,
};

const ALL_ITEMS = [mockRateItem, mockTicketItem, mockAssemblyItem, mockMaintenanceItem];

const ADMIN = { id: USER_ID, role: 'admin', studioId: STUDIO_ID, sessionId: 's1', email: 'a@x.it' };
const STAFF_NO_STUDIO = { id: USER_ID, role: 'staff', studioId: null, sessionId: 's1', email: 'a@x.it' };
const CONDOMINO = { id: 'cu1', role: 'condomino', studioId: null, sessionId: 's2', email: 'c@x.it' };
const SUPERUSER = { id: 'su1', role: 'superuser', studioId: null, sessionId: 's3', email: 'root@x.it' };

function createMocks(items = ALL_ITEMS) {
  return {
    prisma: {
      client: {
        agendaItem: {
          findMany: jest.fn(() => Promise.resolve(items)),
          count: jest.fn(() => Promise.resolve(items.length)),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: CONDOMINO_ID, isActive: true, buildingId: 'b1' }])),
        },
        unitCondomino: {
          count: jest.fn(() => Promise.resolve(1)),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ ticketResponseTimeoutDays: 2 })),
        },
        ticketMessage: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
      },
    },
  };
}

describe('AgendaService', () => {
  let service: AgendaService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new AgendaService(mocks.prisma as never);
  });

  describe('list', () => {
    it('aggregates items from all modules for admin scoped to studio', async () => {
      const result = await service.list(ADMIN as never, {});
      expect(result.data).toHaveLength(4);
      const types = result.data.map((i) => i.type);
      expect(types).toEqual(expect.arrayContaining(['rate', 'ticket', 'assembly', 'maintenance']));
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ studioId: STUDIO_ID }),
          orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
        }),
      );
    });

    it('returns agenda items scoped to condomino for condomino user', async () => {
      await service.list(CONDOMINO as never, {});
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ condominoId: CONDOMINO_ID }),
        }),
      );
    });

    it('returns agenda items without tenant filter for superuser', async () => {
      await service.list(SUPERUSER as never, {});
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({ studioId: expect.anything() }),
        }),
      );
    });

    it('throws when staff has no studio', async () => {
      await expect(service.list(STAFF_NO_STUDIO as never, {})).rejects.toThrow(ForbiddenException);
    });

    it('applies type and priority filters', async () => {
      await service.list(ADMIN as never, { type: 'rate', priority: 'alta' } as never);
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: 'rate', priority: 'alta' }),
        }),
      );
    });

    it('applies buildingId filter', async () => {
      await service.list(ADMIN as never, { buildingId: BUILDING_ID } as never);
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ buildingId: BUILDING_ID }),
        }),
      );
    });

    it('applies dateFrom and dateTo range filter on dueDate', async () => {
      await service.list(ADMIN as never, { dateFrom: '2026-04-01', dateTo: '2026-04-30' } as never);
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dueDate: { gte: new Date('2026-04-01'), lte: new Date('2026-04-30') },
          }),
        }),
      );
    });

    it('applies search filter on title', async () => {
      await service.list(ADMIN as never, { search: 'rata' } as never);
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ title: { contains: 'rata', mode: 'insensitive' } }),
        }),
      );
    });

    it('maps dueDate to iso date string and includes building name', async () => {
      const result = await service.list(ADMIN as never, {});
      const rate = result.data.find((i) => i.type === 'rate');
      expect(rate?.dueDate).toBe('2026-03-31');
      expect(rate?.buildingName).toBe('Aurora');
      expect(rate?.linkedId).toBe('r1');
    });

    it('returns empty scope when condomino is inactive', async () => {
      mocks.prisma.client.condomino.findMany.mockResolvedValueOnce([
        { id: CONDOMINO_ID, isActive: false, buildingId: 'b1' },
      ]);
      mocks.prisma.client.unitCondomino.count.mockResolvedValueOnce(0);
      await service.list(CONDOMINO as never, {});
      expect(mocks.prisma.client.agendaItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ condominoId: '00000000-0000-0000-0000-000000000000' }),
        }),
      );
    });
  });

  describe('awaitingAdminResponse on tickets', () => {
    it('flags ticket as awaiting when there are no messages at all', async () => {
      (mocks.prisma.client.ticketMessage.findMany as jest.Mock).mockResolvedValueOnce([]);
      const result = await service.list(ADMIN as never, {});
      const t = result.data.find((i) => i.type === 'ticket');
      expect(t?.awaitingAdminResponse).toBe(true);
      expect(t?.priority).toBe('alta');
    });

    it('flags ticket as awaiting when last message is from condomino beyond timeout', async () => {
      const old = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
      (mocks.prisma.client.ticketMessage.findMany as jest.Mock).mockResolvedValueOnce([
        { ticketId: 't1', createdAt: old, sender: { role: 'condomino' } },
      ]);
      const result = await service.list(ADMIN as never, {});
      const t = result.data.find((i) => i.type === 'ticket');
      expect(t?.awaitingAdminResponse).toBe(true);
    });

    it('does not flag when last message is from admin', async () => {
      (mocks.prisma.client.ticketMessage.findMany as jest.Mock).mockResolvedValueOnce([
        { ticketId: 't1', createdAt: new Date(), sender: { role: 'admin' } },
      ]);
      const result = await service.list(ADMIN as never, {});
      const t = result.data.find((i) => i.type === 'ticket');
      expect(t?.awaitingAdminResponse).toBeUndefined();
    });

    it('does not flag when last message is from condomino but within timeout', async () => {
      const recent = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);
      (mocks.prisma.client.ticketMessage.findMany as jest.Mock).mockResolvedValueOnce([
        { ticketId: 't1', createdAt: recent, sender: { role: 'condomino' } },
      ]);
      const result = await service.list(ADMIN as never, {});
      const t = result.data.find((i) => i.type === 'ticket');
      expect(t?.awaitingAdminResponse).toBeUndefined();
    });
  });
});
