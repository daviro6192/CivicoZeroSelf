import { JwtStrategy } from '../strategies/jwt.strategy';

describe('JwtStrategy', () => {
  it('throws when JWT_SECRET is not configured', () => {
    const config = { get: jest.fn(() => undefined) };
    expect(() => new JwtStrategy(config as any)).toThrow('JWT_SECRET is not configured');
  });

  it('creates strategy when JWT_SECRET is set', () => {
    const config = { get: jest.fn(() => 'test-secret') };
    const strategy = new JwtStrategy(config as any);
    expect(strategy).toBeDefined();
  });

  const payload = { sub: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1' };

  it('validate returns authenticated user from payload with null building when header absent', () => {
    const config = { get: jest.fn(() => 'test-secret') };
    const strategy = new JwtStrategy(config as any);

    const req = { headers: {} } as any;
    const result = strategy.validate(req, payload);

    expect(result).toEqual({
      id: 'u1',
      email: 'a@b.com',
      role: 'admin',
      roles: ['admin'],
      studioId: 'st1',
      sessionId: 's1',
      currentBuildingId: null,
    });
  });

  it('validate reads x-building-id header as currentBuildingId', () => {
    const config = { get: jest.fn(() => 'test-secret') };
    const strategy = new JwtStrategy(config as any);

    const req = { headers: { 'x-building-id': 'b1' } } as any;
    expect(strategy.validate(req, payload).currentBuildingId).toBe('b1');
  });

  it('validate takes the first value when x-building-id header is an array', () => {
    const config = { get: jest.fn(() => 'test-secret') };
    const strategy = new JwtStrategy(config as any);

    const req = { headers: { 'x-building-id': ['b1', 'b2'] } } as any;
    expect(strategy.validate(req, payload).currentBuildingId).toBe('b1');
  });
});
