import { BulkImportSuppliersService } from '../bulk-import-suppliers.service';
import { BadRequestException } from '@nestjs/common';
import type { BulkImportSupplierItemDto } from '@civicozero/shared';

function createMocks() {
  return {
    prisma: {
      client: {
        supplier: {
          createMany: jest.fn(({ data }: { data: unknown[] }) => Promise.resolve({ count: data.length })),
        },
      },
    },
  };
}

function validItem(over: Partial<BulkImportSupplierItemDto> = {}): BulkImportSupplierItemDto {
  return {
    company: 'Pulizie Bianchi srl',
    contact: 'Mario Bianchi',
    email: 'info@pulizie.it',
    phone: '+39 02 1234567',
    piva: '12345678901',
    category: 'pulizie',
    ...over,
  };
}

describe('BulkImportSuppliersService', () => {
  let service: BulkImportSuppliersService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BulkImportSuppliersService(mocks.prisma as never);
  });

  it('generates a non-empty xlsx template', () => {
    const buf = service.generateTemplate();
    expect(buf).toBeInstanceOf(Buffer);
    expect(buf.length).toBeGreaterThan(0);
  });

  it('creates valid suppliers and reports row errors', async () => {
    const res = await service.bulkCreate('st1', [
      validItem(),
      validItem({ email: 'bad' }),
      validItem({ piva: '123' }),
      validItem({ category: 'nonexistent' as never }),
    ]);
    expect(res.created).toBe(1);
    expect(res.errors).toHaveLength(3);
    expect(res.errors[0]?.code).toBe('INVALID_EMAIL');
    expect(res.errors[1]?.code).toBe('INVALID_PIVA');
    expect(res.errors[2]?.code).toBe('INVALID_CATEGORY');
  });

  it('rejects empty list', async () => {
    await expect(service.bulkCreate('st1', [])).rejects.toThrow(BadRequestException);
  });
});
