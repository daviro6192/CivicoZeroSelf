import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { SupplierLinkRequestsService } from '../supplier-link-requests.service';

interface RequestStub {
  id: string;
  toUserId: string;
  fromStudioId: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  iban: string | null;
  address: string | null;
  category: string;
  buildingIds: string[];
  status: string;
  requestedAt: Date;
  expiresAt: Date;
  respondedAt: Date | null;
  fromStudio?: { name: string };
}

function buildRequest(overrides: Partial<RequestStub> = {}): RequestStub {
  return {
    id: 'req-1',
    toUserId: 'u-supplier',
    fromStudioId: 'st1',
    company: 'Idraulica Rossi Srl',
    contact: 'Mario Rossi',
    email: 'mario@idraulica.it',
    phone: '+39 02 1234567',
    piva: '12345678901',
    iban: null,
    address: null,
    category: 'idraulica',
    buildingIds: [],
    status: 'pending',
    requestedAt: new Date('2026-05-01T10:00:00Z'),
    expiresAt: new Date('2999-12-31T00:00:00Z'),
    respondedAt: null,
    fromStudio: { name: 'Studio Rossi' },
    ...overrides,
  };
}

function buildPrismaMock(request: RequestStub): {
  client: Record<string, unknown>;
  _tx: { supplier: { findFirst: jest.Mock; create: jest.Mock }; supplierLinkRequest: { update: jest.Mock } };
} {
  const tx = {
    supplier: {
      findFirst: jest.fn(() => Promise.resolve(null as unknown)),
      create: jest.fn((args: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: 's-new',
          ...args.data,
          rating: null,
          ratingsCount: 0,
          jobsCompleted: 0,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
    },
    supplierLinkRequest: {
      update: jest.fn(() => Promise.resolve(request)),
    },
  };
  return {
    client: {
      supplierLinkRequest: {
        findUnique: jest.fn(() => Promise.resolve(request)),
        findMany: jest.fn(() => Promise.resolve([request])),
        count: jest.fn(() => Promise.resolve(1)),
        update: tx.supplierLinkRequest.update,
      },
      $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    },
    _tx: tx,
  };
}

describe('SupplierLinkRequestsService', () => {
  it('listForUser returns paginated mapped requests', async () => {
    const prisma = buildPrismaMock(buildRequest());
    const service = new SupplierLinkRequestsService(prisma as never);
    const result = await service.listForUser('u-supplier', { page: 1, limit: 20 } as never);
    expect(result.data).toHaveLength(1);
    const first = result.data[0]!;
    expect(first.fromStudioName).toBe('Studio Rossi');
    expect(first.company).toBe('Idraulica Rossi Srl');
  });

  it('getSummaryForUser returns pending count', async () => {
    const prisma = buildPrismaMock(buildRequest());
    (prisma.client.supplierLinkRequest as { count: jest.Mock }).count = jest.fn(() => Promise.resolve(2));
    const service = new SupplierLinkRequestsService(prisma as never);
    expect(await service.getSummaryForUser('u-supplier')).toEqual({ pendingCount: 2 });
  });

  it('accept creates supplier, links it to user and marks request accepted', async () => {
    const request = buildRequest();
    const prisma = buildPrismaMock(request);
    const service = new SupplierLinkRequestsService(prisma as never);
    const result = await service.accept('req-1', 'u-supplier');
    expect(prisma._tx.supplier.create).toHaveBeenCalled();
    expect(prisma._tx.supplierLinkRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: expect.objectContaining({ status: 'accepted' }),
    });
    expect(result.company).toBe('Idraulica Rossi Srl');
  });

  it('accept throws ConflictException if supplier already exists for studio+user', async () => {
    const request = buildRequest();
    const prisma = buildPrismaMock(request);
    prisma._tx.supplier.findFirst = jest.fn(() => Promise.resolve({ id: 's-existing' }));
    const service = new SupplierLinkRequestsService(prisma as never);
    await expect(service.accept('req-1', 'u-supplier')).rejects.toBeInstanceOf(ConflictException);
  });

  it('accept throws BadRequest if request is already processed', async () => {
    const prisma = buildPrismaMock(buildRequest({ status: 'accepted' }));
    const service = new SupplierLinkRequestsService(prisma as never);
    await expect(service.accept('req-1', 'u-supplier')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accept throws BadRequest if request expired', async () => {
    const prisma = buildPrismaMock(buildRequest({ expiresAt: new Date('2000-01-01') }));
    const service = new SupplierLinkRequestsService(prisma as never);
    await expect(service.accept('req-1', 'u-supplier')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accept throws NotFound if request belongs to a different user', async () => {
    const prisma = buildPrismaMock(buildRequest({ toUserId: 'someone-else' }));
    const service = new SupplierLinkRequestsService(prisma as never);
    await expect(service.accept('req-1', 'u-supplier')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('reject marks request as rejected', async () => {
    const prisma = buildPrismaMock(buildRequest());
    const service = new SupplierLinkRequestsService(prisma as never);
    const result = await service.reject('req-1', 'u-supplier');
    expect(prisma._tx.supplierLinkRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: expect.objectContaining({ status: 'rejected' }),
    });
    expect(result.message).toBeTruthy();
  });
});
