import { validateEnv, isValidCronExpression } from './env.validation';

describe('validateEnv', () => {
  it('returns config when APP_URL is set', () => {
    const config = { APP_URL: 'https://app.example.com', OTHER: 'value' };
    expect(validateEnv(config)).toEqual(config);
  });

  it('throws when APP_URL is missing', () => {
    expect(() => validateEnv({})).toThrow('Missing required environment variable: APP_URL');
  });

  it('throws when APP_URL is empty string', () => {
    expect(() => validateEnv({ APP_URL: '' })).toThrow('Missing required environment variable: APP_URL');
  });

  it('throws when ENCRYPTION_KEY is an example value in production', () => {
    const config = {
      APP_URL: 'https://app.example.com',
      NODE_ENV: 'production',
      ENCRYPTION_KEY: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
    };
    expect(() => validateEnv(config)).toThrow('ENCRYPTION_KEY contains an example value');
  });

  it('throws when BACKUP_ENCRYPTION_KEY is an example value in production', () => {
    const config = {
      APP_URL: 'https://app.example.com',
      NODE_ENV: 'production',
      BACKUP_ENCRYPTION_KEY: 'f0e1d2c3b4a5968778695a4b3c2d1e0fa1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
    };
    expect(() => validateEnv(config)).toThrow('BACKUP_ENCRYPTION_KEY contains an example value');
  });

  it('allows example encryption keys outside production', () => {
    const config = {
      APP_URL: 'https://app.example.com',
      NODE_ENV: 'development',
      ENCRYPTION_KEY: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
    };
    expect(validateEnv(config)).toEqual(config);
  });

  it('throws when OPENROUTER_API_KEY is missing in production', () => {
    const config = { APP_URL: 'https://app.example.com', NODE_ENV: 'production' };
    expect(() => validateEnv(config)).toThrow('Missing required environment variable: OPENROUTER_API_KEY');
  });

  it('allows missing OPENROUTER_API_KEY outside production', () => {
    const config = { APP_URL: 'https://app.example.com', NODE_ENV: 'development' };
    expect(validateEnv(config)).toEqual(config);
  });

  it('accepts valid STALE_CHECK_CRON', () => {
    const config = { APP_URL: 'https://app.example.com', STALE_CHECK_CRON: '0 8 * * 1' };
    expect(validateEnv(config)).toEqual(config);
  });

  it('throws when STALE_CHECK_CRON is invalid', () => {
    const config = { APP_URL: 'https://app.example.com', STALE_CHECK_CRON: 'not-a-cron' };
    expect(() => validateEnv(config)).toThrow('Invalid cron expression in STALE_CHECK_CRON');
  });

  it('allows missing STALE_CHECK_CRON', () => {
    const config = { APP_URL: 'https://app.example.com' };
    expect(validateEnv(config)).toEqual(config);
  });
});

describe('isValidCronExpression', () => {
  it.each(['0 8 * * 1', '*/5 * * * *', '0 0 1 1 *', '30 14 * * 0,6', '0 0 1-15 * *', '0 8 * * 1,3,5'])(
    'returns true for valid expression: %s',
    (expr) => {
      expect(isValidCronExpression(expr)).toBe(true);
    },
  );

  it.each(['not-a-cron', '* * *', '0 8 * *', '60 25 32 13 8', '', '* * * * * *'])(
    'returns false for invalid expression: %s',
    (expr) => {
      expect(isValidCronExpression(expr)).toBe(false);
    },
  );
});
