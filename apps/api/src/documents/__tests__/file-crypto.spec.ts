import { randomBytes } from 'crypto';
import { encryptBuffer, decryptBuffer } from '../file-crypto';

describe('file-crypto', () => {
  const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('hex');
  });

  afterAll(() => {
    if (ORIGINAL_KEY === undefined) {
      delete process.env.ENCRYPTION_KEY;
    } else {
      process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
    }
  });

  it('round-trips a small buffer to its original bytes', () => {
    const data = Buffer.from('Bilancio consuntivo 2025');
    const encrypted = encryptBuffer(data);
    expect(encrypted.equals(data)).toBe(false);
    const decrypted = decryptBuffer(encrypted);
    expect(decrypted.equals(data)).toBe(true);
  });

  it('round-trips a large binary buffer (1MB) intact', () => {
    const data = Buffer.alloc(1024 * 1024);
    for (let i = 0; i < data.length; i++) {
      data[i] = i % 256;
    }
    const encrypted = encryptBuffer(data);
    const decrypted = decryptBuffer(encrypted);
    expect(decrypted.equals(data)).toBe(true);
  });

  it('produces different ciphertext for the same plaintext (random iv)', () => {
    const data = Buffer.from('same input');
    const enc1 = encryptBuffer(data);
    const enc2 = encryptBuffer(data);
    expect(enc1.equals(enc2)).toBe(false);
  });

  it('throws on tampered ciphertext (auth tag mismatch)', () => {
    const data = Buffer.from('original');
    const encrypted = encryptBuffer(data);
    const lastIndex = encrypted.length - 1;
    encrypted[lastIndex] = (encrypted[lastIndex] ?? 0) ^ 0xff;
    expect(() => decryptBuffer(encrypted)).toThrow();
  });

  it('throws when ciphertext is too short', () => {
    expect(() => decryptBuffer(Buffer.from([1, 2, 3]))).toThrow('CIPHERTEXT_TOO_SHORT');
  });

  it('throws when ENCRYPTION_KEY is not set', () => {
    const original = process.env.ENCRYPTION_KEY;
    delete process.env.ENCRYPTION_KEY;
    expect(() => encryptBuffer(Buffer.from('x'))).toThrow('ENCRYPTION_KEY is not set');
    process.env.ENCRYPTION_KEY = original;
  });

  it('round-trips with AAD', () => {
    const data = Buffer.from('secret document');
    const aad = 'doc-id:studio-id';
    const encrypted = encryptBuffer(data, aad);
    const decrypted = decryptBuffer(encrypted, aad);
    expect(decrypted.equals(data)).toBe(true);
  });

  it('rejects decryption with wrong AAD', () => {
    const data = Buffer.from('secret document');
    const encrypted = encryptBuffer(data, 'doc-id:studio-id');
    expect(() => decryptBuffer(encrypted, 'wrong:aad')).toThrow();
  });

  it('falls back to no-AAD for legacy ciphertext', () => {
    const data = Buffer.from('legacy document');
    const encrypted = encryptBuffer(data);
    const decrypted = decryptBuffer(encrypted, 'doc-id:studio-id');
    expect(decrypted.equals(data)).toBe(true);
  });
});
