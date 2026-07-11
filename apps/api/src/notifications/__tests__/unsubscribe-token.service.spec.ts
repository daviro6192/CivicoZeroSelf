import { UnsubscribeTokenService } from '../unsubscribe-token.service';

function createConfig(secret = 'test-secret', appUrl = 'https://api.civicozero.app'): { getOrThrow: jest.Mock } {
  const values: Record<string, string> = { JWT_SECRET: secret, APP_URL: appUrl };
  return { getOrThrow: jest.fn((key: string) => values[key] ?? '') };
}

describe('UnsubscribeTokenService', () => {
  let service: UnsubscribeTokenService;

  beforeEach(() => {
    service = new UnsubscribeTokenService(createConfig() as never);
  });

  it('generates a deterministic token for the same input', () => {
    const a = service.generate('user1', 'ticket');
    const b = service.generate('user1', 'ticket');
    expect(a).toBe(b);
  });

  it('verify returns the original payload for a valid token', () => {
    const token = service.generate('user1', 'communication');
    expect(service.verify(token)).toEqual({ userId: 'user1', notificationType: 'communication' });
  });

  it('verify returns null for tampered payload', () => {
    const token = service.generate('user1', 'ticket');
    const tampered = `${Buffer.from('user2:ticket').toString('base64url')}.${token.split('.')[1]}`;
    expect(service.verify(tampered)).toBeNull();
  });

  it('verify returns null for malformed token', () => {
    expect(service.verify('garbage')).toBeNull();
    expect(service.verify('a.b.c')).toBeNull();
    expect(service.verify('')).toBeNull();
  });

  it('verify returns null for unknown notification type', () => {
    const fakePayload = Buffer.from('user1:not-a-real-type').toString('base64url');
    const fakeService = new UnsubscribeTokenService(createConfig() as never);
    const sig = (fakeService as unknown as { sign: (p: string) => string }).sign(fakePayload);
    expect(service.verify(`${fakePayload}.${sig}`)).toBeNull();
  });

  it('verify returns null when signed with a different secret', () => {
    const other = new UnsubscribeTokenService(createConfig('other-secret') as never);
    const tokenWithOtherSecret = other.generate('user1', 'ticket');
    expect(service.verify(tokenWithOtherSecret)).toBeNull();
  });

  it('buildUrl produces a verifiable absolute url', () => {
    const url = service.buildUrl('user1', 'ticket');
    expect(url).toMatch(/^https:\/\/api\.civicozero\.app\/api\/v1\/notifications\/preferences\/unsubscribe\?token=/);
    const tokenParam = decodeURIComponent(url.split('token=')[1] ?? '');
    expect(service.verify(tokenParam)).toEqual({ userId: 'user1', notificationType: 'ticket' });
  });
});
