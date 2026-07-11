import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  AccessRequestRecord,
  mapAccessRequestToResponse,
  resolveTitolo,
  resolveUnitForApproval,
  verifyBuildingOwnership,
} from '../building-access-requests.helpers';

const RECORD: AccessRequestRecord = {
  id: 'r1',
  buildingId: 'b1',
  status: 'pending',
  firstName: 'Mario',
  lastName: 'Rossi',
  email: 'm@r.it',
  phone: '+39 333',
  codiceFiscale: 'CF',
  unitLabel: 'int 5',
  notes: 'note',
  processedAt: new Date('2026-04-01'),
  processedById: 'u1',
  rejectionReason: 'rej',
  createdCondominoId: 'c1',
  createdAt: new Date('2026-03-01'),
  building: { name: 'Aurora' },
  processedBy: { firstName: 'Anna', lastName: 'Verdi' },
};

describe('mapAccessRequestToResponse', () => {
  it('maps all fields including optionals', () => {
    const out = mapAccessRequestToResponse(RECORD);
    expect(out.id).toBe('r1');
    expect(out.buildingName).toBe('Aurora');
    expect(out.processedByName).toBe('Anna Verdi');
    expect(out.processedAt).toBe(new Date('2026-04-01').toISOString());
    expect(out.codiceFiscale).toBe('CF');
  });

  it('maps undefined when optional fields are null', () => {
    const out = mapAccessRequestToResponse({
      ...RECORD,
      phone: null,
      codiceFiscale: null,
      unitLabel: null,
      notes: null,
      processedAt: null,
      processedBy: null,
      rejectionReason: null,
      createdCondominoId: null,
    });
    expect(out.phone).toBeUndefined();
    expect(out.processedByName).toBeUndefined();
    expect(out.processedAt).toBeUndefined();
  });
});

describe('verifyBuildingOwnership', () => {
  function prismaWith(building: Record<string, unknown> | null): { client: { building: { findUnique: jest.Mock } } } {
    return { client: { building: { findUnique: jest.fn().mockResolvedValue(building) } } };
  }

  it('returns building when studio matches and active', async () => {
    const prisma = prismaWith({ id: 'b1', name: 'X', qrTokenVersion: 2, studioId: 's1', isActive: true });
    const out = await verifyBuildingOwnership(prisma as never, 'b1', 's1');
    expect(out.qrTokenVersion).toBe(2);
  });

  it('throws NotFound when wrong studio', async () => {
    const prisma = prismaWith({ id: 'b1', name: 'X', qrTokenVersion: 0, studioId: 'other', isActive: true });
    await expect(verifyBuildingOwnership(prisma as never, 'b1', 's1')).rejects.toThrow(NotFoundException);
  });

  it('throws NotFound when inactive', async () => {
    const prisma = prismaWith({ id: 'b1', name: 'X', qrTokenVersion: 0, studioId: 's1', isActive: false });
    await expect(verifyBuildingOwnership(prisma as never, 'b1', 's1')).rejects.toThrow(NotFoundException);
  });
});

describe('resolveUnitForApproval', () => {
  it('returns existing unitId when valid for building', async () => {
    const prisma = {
      client: { unit: { findUnique: jest.fn().mockResolvedValue({ buildingId: 'b1' }), create: jest.fn() } },
    };
    const out = await resolveUnitForApproval(prisma as never, 'b1', { unitId: 'u-1' });
    expect(out).toBe('u-1');
  });

  it('throws when unit not in building', async () => {
    const prisma = {
      client: { unit: { findUnique: jest.fn().mockResolvedValue({ buildingId: 'other' }), create: jest.fn() } },
    };
    await expect(resolveUnitForApproval(prisma as never, 'b1', { unitId: 'u-1' })).rejects.toThrow(BadRequestException);
  });

  it('creates a new unit when newUnit is provided', async () => {
    const prisma = {
      client: {
        unit: {
          findUnique: jest.fn(),
          create: jest.fn().mockResolvedValue({ id: 'u-new' }),
          count: jest.fn().mockResolvedValue(1),
        },
        building: {
          findUnique: jest.fn().mockResolvedValue({ unitsCount: 10, revisoreObbligatorio: false }),
          update: jest.fn(),
        },
      },
    };
    const out = await resolveUnitForApproval(prisma as never, 'b1', {
      newUnit: { number: '5', floor: 1, type: 'appartamento', sqm: 80, millesimi: 40 },
    });
    expect(out).toBe('u-new');
    expect(prisma.client.unit.create).toHaveBeenCalled();
  });

  it('returns undefined when no unit info given', async () => {
    const prisma = { client: { unit: { findUnique: jest.fn(), create: jest.fn() } } };
    const out = await resolveUnitForApproval(prisma as never, 'b1', {});
    expect(out).toBeUndefined();
  });
});

describe('resolveTitolo', () => {
  it('defaults to proprietario when unit specified without titolo', () => {
    expect(resolveTitolo({ unitId: 'u' })).toBe('proprietario');
  });
  it('returns explicit titolo', () => {
    expect(resolveTitolo({ unitId: 'u', titolo: 'affittuario' })).toBe('affittuario');
  });
  it('returns undefined when no unit involved', () => {
    expect(resolveTitolo({})).toBeUndefined();
  });
});
