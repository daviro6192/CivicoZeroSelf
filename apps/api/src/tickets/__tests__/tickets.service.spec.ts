import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { TicketsService } from '../tickets.service';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';
const TICKET_ID = 't1';
const CONDOMINO_ID = 'c1';
const USER_ID = 'u1';

const mockTicket = {
  id: TICKET_ID,
  title: 'Perdita acqua',
  description: 'Macchia di umidita',
  category: 'intervento',
  status: 'aperto',
  priority: 'alta',
  buildingId: BUILDING_ID,
  condominoId: CONDOMINO_ID,
  assignedToId: null,
  createdAt: new Date('2026-04-01'),
  updatedAt: new Date('2026-04-01'),
  building: { name: 'Aurora', studioId: STUDIO_ID },
  condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
  assignedTo: null,
  messages: [],
};

const ADMIN = { id: USER_ID, role: 'admin', studioId: STUDIO_ID, sessionId: 's1', email: 'a@x.it' };
const CONDOMINO = { id: 'cond-user', role: 'condomino', studioId: null, sessionId: 's2', email: 'c@x.it' };

const mockMessage = {
  id: 'm1',
  ticketId: TICKET_ID,
  senderId: USER_ID,
  body: 'Interveniamo domani',
  createdAt: new Date('2026-04-02'),
  sender: { firstName: 'Admin', lastName: 'User' },
};

function createMocks() {
  return {
    prisma: {
      client: {
        ticket: {
          findMany: jest.fn(() => Promise.resolve([mockTicket])),
          findUnique: jest.fn(() => Promise.resolve(mockTicket)),
          create: jest.fn(() => Promise.resolve(mockTicket)),
          update: jest.fn(() => Promise.resolve({ ...mockTicket, status: 'in_lavorazione' })),
          count: jest.fn(() => Promise.resolve(1)),
        },
        ticketMessage: {
          create: jest.fn(() => Promise.resolve(mockMessage)),
        },
        condomino: {
          findMany: jest.fn(() =>
            Promise.resolve([{ id: CONDOMINO_ID, isActive: true, userId: 'cond-user', buildingId: BUILDING_ID }]),
          ),
          findUnique: jest.fn(() => Promise.resolve({ userId: 'cond-user' })),
        },
        user: {
          findUnique: jest.fn(() => Promise.resolve({ firstName: 'Cond', lastName: 'Test' })),
        },
      },
    },
    notifications: {
      create: jest.fn(() => Promise.resolve(null)),
    },
    ticketNotifications: {
      notifyTicketCreated: jest.fn(() => Promise.resolve()),
      notifyNewMessage: jest.fn(() => Promise.resolve()),
      notifyStatusChange: jest.fn(() => Promise.resolve()),
      notifyAssignment: jest.fn(() => Promise.resolve()),
    },
  };
}

describe('TicketsService', () => {
  let service: TicketsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new TicketsService(
      mocks.prisma as never,
      mocks.notifications as never,
      mocks.ticketNotifications as never,
    );
  });

  describe('list', () => {
    it('returns tickets scoped to studio for admin', async () => {
      const result = await service.list(ADMIN as never, {});
      expect(result.data).toHaveLength(1);
      expect(mocks.prisma.client.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ building: { studioId: STUDIO_ID } }),
        }),
      );
    });

    it('returns own tickets for condomino', async () => {
      await service.list(CONDOMINO as never, {});
      expect(mocks.prisma.client.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ condominoId: CONDOMINO_ID }),
        }),
      );
    });

    it('applies status and category filters', async () => {
      await service.list(ADMIN as never, { status: 'aperto', category: 'intervento' } as never);
      expect(mocks.prisma.client.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'aperto', category: 'intervento' }),
        }),
      );
    });
  });

  describe('get', () => {
    it('returns ticket detail for admin', async () => {
      const result = await service.get(TICKET_ID, ADMIN as never);
      expect(result.id).toBe(TICKET_ID);
      expect(result.condominoName).toBe('Mario Rossi');
    });

    it('rejects when ticket from other studio', async () => {
      const otherAdmin = { ...ADMIN, studioId: 'other' };
      await expect(service.get(TICKET_ID, otherAdmin as never)).rejects.toThrow(NotFoundException);
    });

    it('throws when ticket not found', async () => {
      (mocks.prisma.client.ticket.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('missing', ADMIN as never)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const dto = {
      title: 'Perdita acqua',
      description: 'Macchia di umidita nel bagno',
      category: 'intervento' as const,
      buildingId: BUILDING_ID,
    };

    it('creates ticket for active condomino', async () => {
      const result = await service.create(dto, CONDOMINO as never);
      expect(result.id).toBe(TICKET_ID);
      expect(mocks.prisma.client.ticket.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: dto.title,
            description: dto.description,
            category: dto.category,
            buildingId: BUILDING_ID,
            condominoId: CONDOMINO_ID,
            priority: 'media',
          }),
        }),
      );
    });

    it('rejects when condomino not found', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      await expect(service.create(dto, CONDOMINO as never)).rejects.toThrow(ForbiddenException);
    });

    it('rejects when condomino is inactive', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([
        { id: CONDOMINO_ID, isActive: false, userId: 'cond-user', buildingId: BUILDING_ID },
      ]);
      await expect(service.create(dto, CONDOMINO as never)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('addMessage', () => {
    it('creates message and returns dto', async () => {
      const result = await service.addMessage(TICKET_ID, ADMIN as never, { body: 'Interveniamo domani' });
      expect(result.id).toBe('m1');
      expect(result.body).toBe('Interveniamo domani');
      expect(result.senderName).toBe('Admin User');
      expect(mocks.prisma.client.ticketMessage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { ticketId: TICKET_ID, senderId: USER_ID, body: 'Interveniamo domani' },
        }),
      );
    });

    it('throws when ticket not found', async () => {
      (mocks.prisma.client.ticket.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.addMessage('missing', ADMIN as never, { body: 'test' })).rejects.toThrow(NotFoundException);
    });

    it('rejects when user has no access', async () => {
      const otherAdmin = { ...ADMIN, studioId: 'other' };
      await expect(service.addMessage(TICKET_ID, otherAdmin as never, { body: 'test' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateTicket', () => {
    it('updates status and returns dto', async () => {
      const result = await service.updateTicket(TICKET_ID, STUDIO_ID, { status: 'in_lavorazione' }, USER_ID);
      expect(result.status).toBe('in_lavorazione');
      expect(mocks.prisma.client.ticket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: TICKET_ID },
          data: expect.objectContaining({ status: 'in_lavorazione' }),
        }),
      );
    });

    it('throws when ticket not found', async () => {
      (mocks.prisma.client.ticket.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.updateTicket('missing', STUDIO_ID, { status: 'risolto' }, USER_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws when ticket belongs to another studio', async () => {
      await expect(service.updateTicket(TICKET_ID, 'other-studio', { status: 'risolto' }, USER_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('creates notification when status changes', async () => {
      await service.updateTicket(TICKET_ID, STUDIO_ID, { status: 'in_lavorazione' }, USER_ID);
      expect(mocks.notifications.create).toHaveBeenCalledWith('cond-user', {
        type: 'ticket',
        title: 'Aggiornamento segnalazione',
        body: expect.stringContaining('in_lavorazione'),
        link: `/connect/segnalazioni/${TICKET_ID}`,
      });
    });

    it('skips notification when status does not change', async () => {
      await service.updateTicket(TICKET_ID, STUDIO_ID, { priority: 'bassa' }, USER_ID);
      expect(mocks.notifications.create).not.toHaveBeenCalled();
    });
  });

  describe('assignTicket', () => {
    it('updates assignedToId and returns dto', async () => {
      const staffId = 'staff-1';
      await service.assignTicket(TICKET_ID, STUDIO_ID, staffId);
      expect(mocks.prisma.client.ticket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: TICKET_ID },
          data: { assignedToId: staffId },
        }),
      );
    });
  });
});
