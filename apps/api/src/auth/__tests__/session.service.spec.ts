import { Prisma } from '@prisma/client';
import { SessionService } from '../session.service';

function createMocks() {
  return {
    prisma: {
      client: {
        session: {
          create: jest.fn(() => Promise.resolve({ id: 'sess-1' })),
          findMany: jest.fn(() => Promise.resolve([])),
          findFirst: jest.fn(() => Promise.resolve(null)),
          delete: jest.fn(() => Promise.resolve()),
          update: jest.fn(() => Promise.resolve()),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ plan: { maxSessions: 3 } })),
        },
        $transaction: jest.fn((cb: (tx: any) => Promise<unknown>) =>
          cb({
            session: {
              findFirst: jest.fn(() => Promise.resolve(null)),
              delete: jest.fn(() => Promise.resolve()),
            },
          }),
        ),
      },
    },
    tokenService: {
      revokeSession: jest.fn(() => Promise.resolve()),
    },
    redis: {
      set: jest.fn(() => Promise.resolve('OK')),
      get: jest.fn(() => Promise.resolve(null)),
      del: jest.fn(() => Promise.resolve(1)),
    },
  };
}

describe('SessionService', () => {
  let service: SessionService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new SessionService(mocks.prisma as any, mocks.tokenService as any, mocks.redis as any);
  });

  it('creates a session and returns sessionId', async () => {
    const id = await service.createSession('u1', '1.2.3.4', 'ua');
    expect(typeof id).toBe('string');
    expect(mocks.prisma.client.session.create).toHaveBeenCalled();
  });

  it('allows login when sessions below limit', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([{ id: 's1' }]);
    const result = await service.checkSessionLimit('u1', 'admin', 'st1');
    expect(result.allowed).toBe(true);
  });

  it('denies login when sessions at limit', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([{ id: 's1' }, { id: 's2' }, { id: 's3' }]);
    const result = await service.checkSessionLimit('u1', 'admin', 'st1');
    expect(result.allowed).toBe(false);
  });

  it('allows up to 5 sessions for condomino role', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([
      { id: 's1' },
      { id: 's2' },
      { id: 's3' },
      { id: 's4' },
    ]);
    const result = await service.checkSessionLimit('u1', 'condomino', null);
    expect(result.allowed).toBe(true);
  });

  it('denies login when condomino sessions at limit', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([
      { id: 's1' },
      { id: 's2' },
      { id: 's3' },
      { id: 's4' },
      { id: 's5' },
    ]);
    const result = await service.checkSessionLimit('u1', 'condomino', null);
    expect(result.allowed).toBe(false);
  });

  it('allows up to 2 sessions for superuser role', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([{ id: 's1' }]);
    const result = await service.checkSessionLimit('u1', 'superuser', null);
    expect(result.allowed).toBe(true);
  });

  it('denies login when superuser sessions at limit', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([{ id: 's1' }, { id: 's2' }]);
    const result = await service.checkSessionLimit('u1', 'superuser', null);
    expect(result.allowed).toBe(false);
  });

  it('destroySession revokes token and deletes from db', async () => {
    await service.destroySession('sess-1');
    expect(mocks.tokenService.revokeSession).toHaveBeenCalledWith('sess-1');
    expect(mocks.prisma.client.session.delete).toHaveBeenCalled();
  });

  it('disconnectOldest uses a transaction and revokes token', async () => {
    const oldest = { id: 'old-1' };
    const txSession = {
      findFirst: jest.fn(() => Promise.resolve(oldest)),
      delete: jest.fn(() => Promise.resolve()),
    };
    (mocks.prisma.client.$transaction as jest.Mock).mockImplementation((cb: any) => cb({ session: txSession }));

    await service.disconnectOldest('u1');

    expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    expect(txSession.findFirst).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      orderBy: { lastActive: 'asc' },
    });
    expect(txSession.delete).toHaveBeenCalledWith({ where: { id: 'old-1' } });
    expect(mocks.tokenService.revokeSession).toHaveBeenCalledWith('old-1');
  });

  it('disconnectOldest does nothing when no sessions exist', async () => {
    await service.disconnectOldest('u1');

    expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
    expect(mocks.tokenService.revokeSession).not.toHaveBeenCalled();
  });

  it('destroySession ignores P2025 record-not-found error', async () => {
    const p2025 = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '5.0.0',
    });
    (mocks.prisma.client.session.delete as jest.Mock).mockRejectedValue(p2025);

    await expect(service.destroySession('sess-1')).resolves.toBeUndefined();
  });

  it('destroySession re-throws non-P2025 errors', async () => {
    const dbError = new Error('Connection refused');
    (mocks.prisma.client.session.delete as jest.Mock).mockRejectedValue(dbError);

    await expect(service.destroySession('sess-1')).rejects.toThrow('Connection refused');
  });

  it('updateLastActive ignores P2025 record-not-found error', async () => {
    const p2025 = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '5.0.0',
    });
    (mocks.prisma.client.session.update as jest.Mock).mockRejectedValue(p2025);

    await expect(service.updateLastActive('sess-1')).resolves.toBeUndefined();
  });

  it('updateLastActive re-throws non-P2025 errors', async () => {
    const dbError = new Error('Connection refused');
    (mocks.prisma.client.session.update as jest.Mock).mockRejectedValue(dbError);

    await expect(service.updateLastActive('sess-1')).rejects.toThrow('Connection refused');
  });
  it('getUserSessions marks current session', async () => {
    (mocks.prisma.client.session.findMany as jest.Mock).mockResolvedValue([
      { id: 's1', ip: '1.2.3.4', userAgent: 'ua', createdAt: new Date(), lastActive: new Date() },
      { id: 's2', ip: '5.6.7.8', userAgent: 'ua2', createdAt: new Date(), lastActive: new Date() },
    ]);
    const sessions = await service.getUserSessions('u1', 's1');
    expect(sessions[0]!.current).toBe(true);
    expect(sessions[1]!.current).toBe(false);
  });
});
