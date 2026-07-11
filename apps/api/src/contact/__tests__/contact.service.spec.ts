jest.mock('../../email/templates/render', () => ({
  renderContactNotification: jest.fn(() => Promise.resolve('<html>admin</html>')),
  renderContactConfirmation: jest.fn(() => Promise.resolve('<html>confirm</html>')),
}));

import { HttpException } from '@nestjs/common';
import { ContactService } from '../contact.service';
import { renderContactNotification, renderContactConfirmation } from '../../email/templates/render';

function createMocks() {
  const rateStore = new Map<string, number>();

  return {
    prisma: {
      client: {
        contactRequest: {
          create: jest.fn(() => Promise.resolve({ id: 'cr-1' })),
        },
      },
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job-1')),
    },
    turnstile: {
      verify: jest.fn(() => Promise.resolve()),
    },
    redis: {
      incr: jest.fn((key: string) => {
        const current = (rateStore.get(key) ?? 0) + 1;
        rateStore.set(key, current);
        return Promise.resolve(current);
      }),
      expire: jest.fn(() => Promise.resolve(1)),
    },
  };
}

describe('ContactService', () => {
  let service: ContactService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new ContactService(
      mocks.prisma as any,
      mocks.emailQueue as any,
      mocks.turnstile as any,
      mocks.redis as any,
    );
  });

  it('submits a contact form successfully', async () => {
    const result = await service.submit(
      { name: 'Test', email: 'test@test.com', message: 'Hello', turnstileToken: 'token' },
      '127.0.0.1',
    );

    expect(result.message).toBe('Contact request submitted');
    expect(mocks.prisma.client.contactRequest.create).toHaveBeenCalled();
    expect(mocks.emailQueue.enqueue).toHaveBeenCalledTimes(2);
    expect(mocks.turnstile.verify).toHaveBeenCalledWith('token', '127.0.0.1');
  });

  it('rate limits after 3 requests per minute', async () => {
    const input = { name: 'Test', email: 'test@test.com', message: 'Hello', turnstileToken: 'tok' };
    const ip = '1.2.3.4';

    await service.submit(input, ip);
    await service.submit(input, ip);
    await service.submit(input, ip);

    await expect(service.submit(input, ip)).rejects.toThrow(HttpException);
  });

  it('passes raw input to react-email templates which auto-escape it on render', async () => {
    await service.submit(
      {
        name: '<script>alert("xss")</script>',
        email: 'a&b@test.com',
        message: '<img src=x onerror=alert(1)>',
        turnstileToken: 'token',
      },
      '127.0.0.1',
    );

    expect(renderContactNotification).toHaveBeenCalledWith({
      senderName: '<script>alert("xss")</script>',
      senderEmail: 'a&b@test.com',
      message: '<img src=x onerror=alert(1)>',
    });
    expect(renderContactConfirmation).toHaveBeenCalledWith({ name: '<script>alert("xss")</script>' });
  });

  it('validates turnstile token', async () => {
    mocks.turnstile.verify.mockRejectedValueOnce(new Error('Turnstile failed'));

    await expect(
      service.submit({ name: 'Test', email: 'test@test.com', message: 'Hi', turnstileToken: 'bad' }, '127.0.0.1'),
    ).rejects.toThrow();
  });
});
