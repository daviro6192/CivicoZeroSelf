import { TransactionalEmailService } from '../transactional-email.service';

function createMocks() {
  return {
    prisma: {
      client: {
        notificationPreference: {
          findUnique: jest.fn(),
        },
        studio: {
          findUnique: jest.fn(() =>
            Promise.resolve({
              name: 'Studio Alpha',
              piva: '123',
              codiceFiscale: null,
              address: 'Via X',
              city: 'Roma',
              email: 'studio@test.it',
              phone: null,
              pec: null,
            }),
          ),
        },
      },
    },
    emailQueue: { enqueue: jest.fn(() => Promise.resolve('job-1')) },
    unsubscribeTokens: { buildUrl: jest.fn(() => 'https://app.test/unsubscribe?token=t') },
  };
}

describe('TransactionalEmailService', () => {
  let service: TransactionalEmailService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new TransactionalEmailService(
      mocks.prisma as never,
      mocks.emailQueue as never,
      mocks.unsubscribeTokens as never,
    );
  });

  it('enqueues email when no preference exists (default opt-in)', async () => {
    (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue(null);
    const render = jest.fn(() => Promise.resolve('<html>body</html>'));

    const result = await service.send({
      to: 'user@test.it',
      userId: 'u1',
      notificationType: 'ticket',
      studioId: 'st1',
      subject: 'Subj',
      templateSlug: 'ticket',
      render,
    });

    expect(result).toBe('job-1');
    expect(render).toHaveBeenCalledWith(
      expect.objectContaining({
        studioInfo: expect.objectContaining({ name: 'Studio Alpha' }),
        unsubscribeUrl: expect.stringContaining('unsubscribe'),
      }),
    );
    expect(mocks.emailQueue.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@test.it',
        subject: 'Subj',
        html: '<html>body</html>',
        templateSlug: 'ticket',
        studioId: 'st1',
      }),
    );
  });

  it('enqueues email when preference has channelEmail true', async () => {
    (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue({ channelEmail: true });
    const render = jest.fn(() => Promise.resolve('<html>body</html>'));

    const result = await service.send({
      to: 'user@test.it',
      userId: 'u1',
      notificationType: 'ticket',
      subject: 'Subj',
      templateSlug: 'ticket',
      render,
    });

    expect(result).toBe('job-1');
    expect(mocks.emailQueue.enqueue).toHaveBeenCalled();
  });

  it('skips enqueue when preference has channelEmail false', async () => {
    (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue({ channelEmail: false });
    const render = jest.fn(() => Promise.resolve('<html>body</html>'));

    const result = await service.send({
      to: 'user@test.it',
      userId: 'u1',
      notificationType: 'ticket',
      subject: 'Subj',
      templateSlug: 'ticket',
      render,
    });

    expect(result).toBeNull();
    expect(render).not.toHaveBeenCalled();
    expect(mocks.emailQueue.enqueue).not.toHaveBeenCalled();
  });

  it('passes undefined studioInfo when studioId is not provided', async () => {
    (mocks.prisma.client.notificationPreference.findUnique as jest.Mock).mockResolvedValue(null);
    const render = jest.fn(() => Promise.resolve('<html>body</html>'));

    await service.send({
      to: 'user@test.it',
      userId: 'u1',
      notificationType: 'ticket',
      subject: 'Subj',
      templateSlug: 'ticket',
      render,
    });

    expect(mocks.prisma.client.studio.findUnique).not.toHaveBeenCalled();
    const ctx = (render as jest.Mock).mock.calls[0][0];
    expect(ctx.studioInfo).toBeUndefined();
  });
});
