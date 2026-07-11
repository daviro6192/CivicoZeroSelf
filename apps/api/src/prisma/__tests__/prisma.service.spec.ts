jest.mock('@prisma/client', () => {
  const mockClient = {
    $connect: jest.fn(() => Promise.resolve()),
    $disconnect: jest.fn(() => Promise.resolve()),
    $extends: jest.fn(function (this: any) {
      return this;
    }),
  };
  return { PrismaClient: jest.fn(() => mockClient) };
});

jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: jest.fn(),
}));

jest.mock('../encryption.extension', () => ({
  encryptionExtension: {},
}));

import { PrismaService } from '../prisma.service';

describe('PrismaService', () => {
  it('exposes a client property', () => {
    const service = new PrismaService();
    expect(service.client).toBeDefined();
  });

  it('connects on module init', async () => {
    const service = new PrismaService();
    await service.onModuleInit();
    // If it doesn't throw, connection was attempted
  });

  it('disconnects on module destroy', async () => {
    const service = new PrismaService();
    await service.onModuleDestroy();
  });
});
