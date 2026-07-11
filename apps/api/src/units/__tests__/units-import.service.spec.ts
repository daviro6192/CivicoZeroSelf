jest.mock('../../buildings/revisore.helpers', () => ({
  recomputeRevisoreObbligatorio: jest.fn(() => Promise.resolve()),
}));

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UnitsImportService } from '../units-import.service';
import { ImportFile } from '../units-import.parser';

function csv(lines: string[]): ImportFile {
  return { buffer: Buffer.from(lines.join('\n'), 'utf8'), originalname: 'unita.csv', mimetype: 'text/csv' };
}

const HEADER = 'numero;piano;tipo;superficie;millesimi';

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'b1', studioId: 'st1', isActive: true })),
        },
        unit: {
          findMany: jest.fn(() => Promise.resolve([] as { number: string }[])),
          createMany: jest.fn(({ data }: { data: unknown[] }) => Promise.resolve({ count: data.length })),
        },
      },
    },
  };
}

describe('UnitsImportService', () => {
  let service: UnitsImportService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new UnitsImportService(mocks.prisma as never);
  });

  it('rejects a building of another studio', async () => {
    mocks.prisma.client.building.findUnique.mockResolvedValueOnce(null as never);
    await expect(service.importFromFile('b1', 'st1', csv([HEADER, '1;0;ufficio;40;10']))).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('imports valid rows and reports the count', async () => {
    const file = csv([HEADER, '12A;3;appartamento;85,5;45,5', '12B;3;appartamento;70;40']);
    const result = await service.importFromFile('b1', 'st1', file);
    expect(result).toEqual({ created: 2, skipped: 0, errors: [] });
    expect(mocks.prisma.client.unit.createMany).toHaveBeenCalledTimes(1);
  });

  it('throws when the number column is missing', async () => {
    const file = csv(['piano;tipo;superficie;millesimi', '3;appartamento;80;40']);
    await expect(service.importFromFile('b1', 'st1', file)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws when there are no data rows', async () => {
    await expect(service.importFromFile('b1', 'st1', csv([HEADER]))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('flags a duplicate number within the file without blocking the rest', async () => {
    const file = csv([HEADER, '1;0;ufficio;40;10', '1;1;negozio;30;8', '2;1;cantina;10;5']);
    const result = await service.importFromFile('b1', 'st1', file);
    expect(result.created).toBe(2);
    expect(result.skipped).toBe(1);
    expect(result.errors[0]).toMatchObject({ row: 3, field: 'numero' });
  });

  it('flags a number already present in the building', async () => {
    mocks.prisma.client.unit.findMany.mockResolvedValueOnce([{ number: '1' }] as never);
    const file = csv([HEADER, '1;0;ufficio;40;10', '2;1;cantina;10;5']);
    const result = await service.importFromFile('b1', 'st1', file);
    expect(result.created).toBe(1);
    expect(result.errors[0]).toMatchObject({ row: 2, field: 'numero' });
  });

  it('collects field-level validation errors and skips those rows', async () => {
    const file = csv([HEADER, '1;0;garage;40;10', '2;1;cantina;10;5']);
    const result = await service.importFromFile('b1', 'st1', file);
    expect(result.created).toBe(1);
    expect(result.errors).toEqual([{ row: 2, field: 'tipo', message: expect.any(String) }]);
  });
});
