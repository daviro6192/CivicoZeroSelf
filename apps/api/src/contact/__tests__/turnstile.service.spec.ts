import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { TurnstileService } from '../turnstile.service';

describe('TurnstileService', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('skips verification when no secret key configured in development', async () => {
    process.env.NODE_ENV = 'development';
    const config = { get: jest.fn(() => undefined) };
    const service = new TurnstileService(config as any);
    await expect(service.verify('token', '1.2.3.4')).resolves.toBeUndefined();
  });

  it('throws when no secret key configured in production', async () => {
    process.env.NODE_ENV = 'production';
    const config = { get: jest.fn(() => undefined) };
    const service = new TurnstileService(config as any);
    await expect(service.verify('token', '1.2.3.4')).rejects.toThrow(InternalServerErrorException);
  });

  it('throws when turnstile returns failure', async () => {
    const config = { get: jest.fn(() => 'secret-key') };
    const service = new TurnstileService(config as any);

    global.fetch = jest.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({ success: false, 'error-codes': ['invalid-input-response'] }),
      }),
    ) as any;

    await expect(service.verify('bad-token', '1.2.3.4')).rejects.toThrow(BadRequestException);
  });

  it('resolves when turnstile returns success', async () => {
    const config = { get: jest.fn(() => 'secret-key') };
    const service = new TurnstileService(config as any);

    global.fetch = jest.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({ success: true }),
      }),
    ) as any;

    await expect(service.verify('good-token', '1.2.3.4')).resolves.toBeUndefined();
  });
});
