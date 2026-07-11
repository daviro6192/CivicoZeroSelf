import { UnauthorizedException } from '@nestjs/common';
import { BuildingAccessTokenService } from '../building-access-token.service';

interface JwtMock {
  signAsync: jest.Mock;
  verifyAsync: jest.Mock;
  decode: jest.Mock;
}

interface PrismaMock {
  client: { building: { findUnique: jest.Mock } };
}

interface ConfigMock {
  getOrThrow: jest.Mock;
}

function makeJwt(): JwtMock {
  return {
    signAsync: jest.fn(() => Promise.resolve('signed-token')),
    verifyAsync: jest.fn(),
    decode: jest.fn(() => ({ exp: Math.floor(Date.now() / 1000) + 3600 })),
  };
}

function makePrisma(building: Record<string, unknown> | null): PrismaMock {
  return {
    client: { building: { findUnique: jest.fn(() => Promise.resolve(building)) } },
  };
}

function makeConfig(): ConfigMock {
  return { getOrThrow: jest.fn(() => 'https://app.example.com') };
}

function createService(jwt: JwtMock, prisma: PrismaMock): BuildingAccessTokenService {
  return new BuildingAccessTokenService(
    jwt as unknown as never,
    prisma as unknown as never,
    makeConfig() as unknown as never,
  );
}

describe('BuildingAccessTokenService', () => {
  it('signs a token with purpose claim and version', async () => {
    const jwt = makeJwt();
    const prisma = makePrisma(null);
    const svc = createService(jwt, prisma);
    const result = await svc.sign('b1', 5);
    expect(jwt.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({ purpose: 'building-access', buildingId: 'b1', version: 5 }),
      expect.objectContaining({ expiresIn: '30d' }),
    );
    expect(result.token).toBe('signed-token');
    expect(result.expiresAt).toBeInstanceOf(Date);
  });

  it('builds public url with token', () => {
    const jwt = makeJwt();
    const prisma = makePrisma(null);
    const svc = createService(jwt, prisma);
    expect(svc.buildPublicUrl('abc')).toBe('https://app.example.com/richiesta-accesso/abc');
  });

  it('verifies a valid token and returns building info', async () => {
    const jwt = makeJwt();
    jwt.verifyAsync.mockResolvedValue({
      purpose: 'building-access',
      buildingId: 'b1',
      version: 3,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const prisma = makePrisma({ id: 'b1', qrTokenVersion: 3, isActive: true });
    const svc = createService(jwt, prisma);
    const result = await svc.verify('valid-token');
    expect(result.buildingId).toBe('b1');
    expect(result.version).toBe(3);
  });

  it('rejects token with wrong purpose', async () => {
    const jwt = makeJwt();
    jwt.verifyAsync.mockResolvedValue({ purpose: 'auth', buildingId: 'b1', version: 1 });
    const prisma = makePrisma(null);
    const svc = createService(jwt, prisma);
    await expect(svc.verify('t')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects token if version does not match current building version', async () => {
    const jwt = makeJwt();
    jwt.verifyAsync.mockResolvedValue({ purpose: 'building-access', buildingId: 'b1', version: 1 });
    const prisma = makePrisma({ id: 'b1', qrTokenVersion: 5, isActive: true });
    const svc = createService(jwt, prisma);
    await expect(svc.verify('t')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects token if building is inactive', async () => {
    const jwt = makeJwt();
    jwt.verifyAsync.mockResolvedValue({ purpose: 'building-access', buildingId: 'b1', version: 1 });
    const prisma = makePrisma({ id: 'b1', qrTokenVersion: 1, isActive: false });
    const svc = createService(jwt, prisma);
    await expect(svc.verify('t')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects when jwt verify throws', async () => {
    const jwt = makeJwt();
    jwt.verifyAsync.mockRejectedValue(new Error('expired'));
    const prisma = makePrisma(null);
    const svc = createService(jwt, prisma);
    await expect(svc.verify('t')).rejects.toThrow(UnauthorizedException);
  });
});
