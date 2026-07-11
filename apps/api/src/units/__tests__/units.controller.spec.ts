jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateUnitDto: class {},
  UpdateUnitDto: class {},
  ListUnitsQueryDto: class {},
  UnitResponseDto: class {},
  UnitsImportResponseDto: class {},
}));

import { BadRequestException } from '@nestjs/common';
import { UnitsController } from '../units.controller';

const MOCK_UNIT = { id: 'u1', buildingId: 'b1', number: '1A', floor: 1 };
const MOCK_IMPORT = { created: 2, skipped: 0, errors: [] };
const MOCK_LIST = {
  data: [MOCK_UNIT],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
  millesimalTotal: 1000,
  millesimalWarning: false,
};

function createMocks() {
  return {
    unitsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      create: jest.fn(() => Promise.resolve(MOCK_UNIT)),
      get: jest.fn(() => Promise.resolve(MOCK_UNIT)),
      update: jest.fn(() => Promise.resolve(MOCK_UNIT)),
      delete: jest.fn(() => Promise.resolve()),
    },
    importService: {
      importFromFile: jest.fn(() => Promise.resolve(MOCK_IMPORT)),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('UnitsController', () => {
  let controller: UnitsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const prisma = {
      client: {
        condomino: { findUnique: jest.fn(() => Promise.resolve(null)) },
        building: { findUnique: jest.fn(() => Promise.resolve(null)) },
      },
    };
    const transferService = { transfer: jest.fn(), getOwnershipHistory: jest.fn() };
    controller = new UnitsController(
      mocks.unitsService as any,
      transferService as any,
      mocks.importService as any,
      prisma as any,
    );
  });

  it('list delegates to service', async () => {
    const result = await controller.list(mockReq(), { buildingId: 'b1' } as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.unitsService.list).toHaveBeenCalledWith('st1', expect.objectContaining({ buildingId: 'b1' }));
  });

  it('create delegates to service', async () => {
    const dto = { floor: 1, number: '1A', type: 'appartamento', sqm: 85, millesimi: 50 };
    const result = await controller.create(mockReq(), 'b1', dto as any);
    expect(result).toEqual(MOCK_UNIT);
    expect(mocks.unitsService.create).toHaveBeenCalledWith('b1', 'st1', dto);
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'u1');
    expect(result).toEqual(MOCK_UNIT);
    expect(mocks.unitsService.get).toHaveBeenCalledWith('u1', 'st1');
  });

  it('update delegates to service', async () => {
    const result = await controller.update(mockReq(), 'u1', { floor: 2 } as any);
    expect(result).toEqual(MOCK_UNIT);
    expect(mocks.unitsService.update).toHaveBeenCalledWith('u1', 'st1', { floor: 2 });
  });

  it('delete returns success message', async () => {
    const result = await controller.delete(mockReq(), 'u1');
    expect(result).toEqual({ message: 'Unit deleted' });
    expect(mocks.unitsService.delete).toHaveBeenCalledWith('u1', 'st1');
  });

  it('import delegates to import service', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'u.csv', size: 1, mimetype: 'text/csv' };
    const result = await controller.importUnits(mockReq(), 'b1', file as any);
    expect(result).toEqual(MOCK_IMPORT);
    expect(mocks.importService.importFromFile).toHaveBeenCalledWith('b1', 'st1', file);
  });

  it('import throws when file is missing', async () => {
    await expect(controller.importUnits(mockReq(), 'b1', undefined)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws when no studioId', async () => {
    await expect(controller.list(mockReq(null), {} as any)).rejects.toThrow('NO_STUDIO');
  });
});
