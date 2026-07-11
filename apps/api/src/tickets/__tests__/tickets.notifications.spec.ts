jest.mock('../../email/templates/render', () => ({
  renderTicketNotification: jest.fn(() => Promise.resolve('<html>ticket</html>')),
}));

import { TicketNotifications } from '../tickets.notifications';

const TICKET = { id: 't1', title: 'Perdita acqua', buildingId: 'b1', condominoId: 'c1' };

function createMocks(opts: { recentMessage?: boolean } = {}) {
  return {
    prisma: {
      client: {
        user: { findMany: jest.fn(() => Promise.resolve([{ id: 'a1', email: 'admin@studio.it' }])) },
        condomino: {
          findUnique: jest.fn(() => Promise.resolve({ user: { id: 'u1', email: 'cond@test.it' } })),
        },
        ticketMessage: {
          findFirst: jest.fn(() => Promise.resolve(opts.recentMessage ? { id: 'm1' } : null)),
        },
      },
    },
    notifications: { create: jest.fn(() => Promise.resolve(null)) },
    transactionalEmail: { send: jest.fn(() => Promise.resolve('job-1')) },
    config: { getOrThrow: jest.fn(() => 'https://app.test') },
  };
}

describe('TicketNotifications', () => {
  let service: TicketNotifications;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new TicketNotifications(
      mocks.prisma as never,
      mocks.notifications as never,
      mocks.transactionalEmail as never,
      mocks.config as never,
    );
  });

  it('notifyTicketCreated sends in-app notification and transactional email to all studio staff', async () => {
    await service.notifyTicketCreated(TICKET, 'studio-1', 'Mario Rossi');

    expect(mocks.prisma.client.user.findMany).toHaveBeenCalledWith({
      where: { studioId: 'studio-1', role: { in: ['admin', 'staff'] }, isActive: true },
      select: { id: true, email: true },
    });
    expect(mocks.notifications.create).toHaveBeenCalledWith(
      'a1',
      expect.objectContaining({ type: 'ticket', link: '/studio/ticket/t1' }),
    );
    expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'admin@studio.it',
        userId: 'a1',
        notificationType: 'ticket',
        studioId: 'studio-1',
        subject: expect.stringContaining('Perdita acqua'),
        templateSlug: 'ticket_notification',
      }),
    );
  });

  it('notifyNewMessage routes to staff when sender is condomino', async () => {
    await service.notifyNewMessage(TICKET, 'studio-1', 'condomino', 'Mario Rossi');

    expect(mocks.prisma.client.user.findMany).toHaveBeenCalled();
    expect(mocks.notifications.create).toHaveBeenCalledWith('a1', expect.objectContaining({ type: 'ticket' }));
    expect(mocks.prisma.client.condomino.findUnique).not.toHaveBeenCalled();
  });

  it('notifyNewMessage routes to condomino when sender is admin/staff', async () => {
    await service.notifyNewMessage(TICKET, 'studio-1', 'admin', 'Admin User');

    expect(mocks.prisma.client.condomino.findUnique).toHaveBeenCalledWith({
      where: { id: 'c1' },
      select: { user: { select: { id: true, email: true } } },
    });
    expect(mocks.notifications.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ link: '/connect/segnalazioni/t1' }),
    );
    expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'cond@test.it', userId: 'u1' }),
    );
  });

  it('notifyStatusChange skips email when actor sent recent message on same ticket (dedup)', async () => {
    mocks = createMocks({ recentMessage: true });
    service = new TicketNotifications(
      mocks.prisma as never,
      mocks.notifications as never,
      mocks.transactionalEmail as never,
      mocks.config as never,
    );
    await service.notifyStatusChange(TICKET, 'studio-1', 'in_lavorazione', 'admin-id');
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('notifyStatusChange sends email when no recent message from actor', async () => {
    await service.notifyStatusChange(TICKET, 'studio-1', 'risolto', 'admin-id');
    expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'cond@test.it', subject: expect.stringContaining('Aggiornamento') }),
    );
  });

  it('notifyStatusChange skips when actor is the condomino itself', async () => {
    await service.notifyStatusChange(TICKET, 'studio-1', 'risolto', 'u1');
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });
});
