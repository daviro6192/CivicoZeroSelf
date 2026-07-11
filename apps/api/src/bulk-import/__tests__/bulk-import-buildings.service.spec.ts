import { BulkImportBuildingsService } from '../bulk-import-buildings.service';
import { ForbiddenException, BadRequestException } from '@nestjs/common';
import type { BulkImportBuildingItemDto } from '@civicozero/shared';

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          createMany: jest.fn(({ data }: { data: unknown[] }) => Promise.resolve({ count: data.length })),
          count: jest.fn(() => Promise.resolve(0)),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'st1', plan: { maxBuildings: 10 } })),
        },
      },
    },
  };
}

function validItem(over: Partial<BulkImportBuildingItemDto> = {}): BulkImportBuildingItemDto {
  return {
    name: 'Test Aurora',
    address: 'Via Roma 1',
    city: 'Milano',
    cap: '20100',
    floors: 3,
    unitsCount: 6,
    elevator: true,
    heating: 'centralizzato',
    ...over,
  };
}

describe('BulkImportBuildingsService', () => {
  let service: BulkImportBuildingsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BulkImportBuildingsService(mocks.prisma as never);
  });

  it('generates a non-empty xlsx template', () => {
    const buf = service.generateTemplate();
    expect(buf).toBeInstanceOf(Buffer);
    expect(buf.length).toBeGreaterThan(0);
  });

  it('all-or-nothing: rolls back when any row has errors', async () => {
    const res = await service.bulkCreate('st1', [validItem(), validItem({ cap: '123' }), validItem({ name: '' })]);
    expect(res.created).toBe(0);
    expect(res.errors).toHaveLength(2);
    expect(res.errors[0]?.code).toBe('INVALID_CAP');
    expect(res.errors[1]?.code).toBe('INVALID_NAME');
  });

  it('imports all rows when none has errors', async () => {
    const res = await service.bulkCreate('st1', [validItem(), validItem({ name: 'Edificio 2' })]);
    expect(res.created).toBeGreaterThan(0);
    expect(res.errors).toEqual([]);
  });

  it('rejects empty list', async () => {
    await expect(service.bulkCreate('st1', [])).rejects.toThrow(BadRequestException);
  });

  it('rejects when over plan limit', async () => {
    (mocks.prisma.client.building.count as jest.Mock).mockResolvedValueOnce(8);
    await expect(service.bulkCreate('st1', [validItem(), validItem(), validItem()])).rejects.toThrow(
      ForbiddenException,
    );
  });
});
