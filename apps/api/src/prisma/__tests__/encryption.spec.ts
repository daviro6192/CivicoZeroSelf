import { randomBytes } from 'crypto';

describe('encryption', () => {
  const TEST_KEY = randomBytes(32).toString('hex');

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
  });

  afterAll(() => {
    delete process.env.ENCRYPTION_KEY;
  });

  // Re-require to pick up env var
  function getModule() {
    jest.resetModules();
    return require('../encryption') as { encrypt: (s: string) => string; decrypt: (s: string) => string };
  }

  it('encrypts and decrypts a string', () => {
    const { encrypt, decrypt } = getModule();
    const plaintext = 'sensitive data';
    const encrypted = encrypt(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(encrypted).toContain(':');
    expect(decrypt(encrypted)).toBe(plaintext);
  });

  it('returns different ciphertext for same plaintext (random IV)', () => {
    const { encrypt } = getModule();
    const a = encrypt('hello');
    const b = encrypt('hello');
    expect(a).not.toBe(b);
  });

  it('decrypt returns ciphertext as-is when format is invalid', () => {
    const { decrypt } = getModule();
    expect(decrypt('not-encrypted')).toBe('not-encrypted');
  });

  it('decrypt returns ciphertext on decryption error and logs warning', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
    const { decrypt } = getModule();
    const corrupted = 'aaa:bbb:ccc';
    expect(decrypt(corrupted)).toBe(corrupted);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('failed to decrypt'), expect.anything());
    warnSpy.mockRestore();
  });

  it('throws when ENCRYPTION_KEY is not set', () => {
    delete process.env.ENCRYPTION_KEY;
    const { encrypt } = getModule();
    expect(() => encrypt('test')).toThrow('ENCRYPTION_KEY is not set');
    process.env.ENCRYPTION_KEY = TEST_KEY;
  });
});
