import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { encryptionExtension } from './encryption.extension';

const connectionString = process.env.DATABASE_URL ?? '';
const adapter = new PrismaPg(connectionString);
const basePrisma = new PrismaClient({ adapter });
const extendedPrisma = basePrisma.$extends(encryptionExtension);

export type ExtendedPrismaClient = typeof extendedPrisma;
export type TxClient = Parameters<Parameters<ExtendedPrismaClient['$transaction']>[0]>[0];

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: ExtendedPrismaClient;

  constructor() {
    this.client = extendedPrisma;
  }

  async onModuleInit(): Promise<void> {
    await basePrisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await basePrisma.$disconnect();
  }
}
