jest.mock('qrcode', () => ({
  toDataURL: jest.fn(() => Promise.resolve('data:image/png;base64,qr')),
}));

import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BuildingAccessRequestsService } from '../building-access-requests.service';

const STUDIO_ID = 'studio-1';
const USER_ID = 'user-1';
const BUILDING = { id: 'b1', name: 'Aurora', studioId: STUDIO_ID, qrTokenVersion: 0, isActive: true };

interface MockClient {
  building: { findUnique: jest.Mock; update: jest.Mock };
  buildingAccessRequest: {
    findUnique: jest.Mock;
    findFirst: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  unit: { findUnique: jest.Mock; create: jest.Mock; count: jest.Mock };
}

interface Mocks {
  prisma: { client: MockClient };
  token: {
    sign: jest.Mock;
    verify: jest.Mock;
    buildPublicUrl: jest.Mock;
  };
  notifier: { notifyAdmins: jest.Mock };
  condomini: { create: jest.Mock };
}

function makeMocks(): Mocks {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn().mockResolvedValue({ ...BUILDING }),
          update: jest.fn().mockResolvedValue({ ...BUILDING, qrTokenVersion: 1 }),
        },
        buildingAccessRequest: {
          findUnique: jest.fn(),
          findFirst: jest.fn(),
          findMany: jest.fn(),
          count: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
        },
        unit: { findUnique: jest.fn(), create: jest.fn(), count: jest.fn().mockResolvedValue(0) },
      },
    },
    token: {
      sign: jest.fn().mockResolvedValue({ token: 'tk', expiresAt: new Date('2026-06-04') }),
      verify: jest.fn(),
      buildPublicUrl: jest.fn().mockReturnValue('https://app.example.com/richiesta-accesso/tk'),
    },
    notifier: { notifyAdmins: jest.fn().mockResolvedValue(undefined) },
    condomini: { create: jest.fn() },
  };
}

function build(mocks: Mocks): BuildingAccessRequestsService {
  return new BuildingAccessRequestsService(
    mocks.prisma as unknown as never,
    mocks.token as unknown as never,
    mocks.notifier as unknown as never,
    mocks.condomini as unknown as never,
  );
}

describe('BuildingAccessRequestsService', () => {
  describe('generateQr', () => {
    it('increments qr version and returns url and qr', async () => {
      const m = makeMocks();
      const svc = build(m);
      const out = await svc.generateQr('b1', STUDIO_ID);
      expect(m.prisma.client.building.update).toHaveBeenCalledWith({
        where: { id: 'b1' },
        data: { qrTokenVersion: 1 },
      });
      expect(out.url).toContain('/richiesta-accesso/tk');
      expect(out.qrDataUrl).toContain('data:image/png');
      expect(out.version).toBe(1);
    });

    it('rejects when building belongs to another studio', async () => {
      const m = makeMocks();
      m.prisma.client.building.findUnique.mockResolvedValue({ ...BUILDING, studioId: 'other' });
      const svc = build(m);
      await expect(svc.generateQr('b1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPublicBuildingInfo', () => {
    it('returns building info when token valid', async () => {
      const m = makeMocks();
      m.token.verify.mockResolvedValue({ buildingId: 'b1', version: 1, expiresAt: new Date() });
      m.prisma.client.building.findUnique.mockResolvedValue({
        name: 'Aurora',
        address: 'Via Roma 1',
        city: 'Milano',
        cap: '20100',
        isActive: true,
      });
      const svc = build(m);
      const info = await svc.getPublicBuildingInfo('tk');
      expect(info.name).toBe('Aurora');
      expect(info.cap).toBe('20100');
    });

    it('throws if building inactive', async () => {
      const m = makeMocks();
      m.token.verify.mockResolvedValue({ buildingId: 'b1', version: 1, expiresAt: new Date() });
      m.prisma.client.building.findUnique.mockResolvedValue({
        name: 'X',
        address: 'a',
        city: 'c',
        cap: '00100',
        isActive: false,
      });
      const svc = build(m);
      await expect(svc.getPublicBuildingInfo('tk')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createPublic', () => {
    function publicDto(over: Partial<Record<string, string>> = {}): {
      firstName: string;
      lastName: string;
      email: string;
    } {
      return { firstName: 'Mario', lastName: 'Rossi', email: 'mario@rossi.it', ...over };
    }

    it('creates a pending request and notifies admins', async () => {
      const m = makeMocks();
      m.token.verify.mockResolvedValue({ buildingId: 'b1', version: 1, expiresAt: new Date() });
      m.prisma.client.building.findUnique.mockResolvedValue({ name: 'Aurora', isActive: true });
      m.prisma.client.buildingAccessRequest.findFirst.mockResolvedValue(null);
      m.prisma.client.buildingAccessRequest.create.mockResolvedValue({ id: 'req-1' });
      const svc = build(m);
      const out = await svc.createPublic('tk', publicDto(), '1.2.3.4');
      expect(out.success).toBe(true);
      expect(m.prisma.client.buildingAccessRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ buildingId: 'b1', email: 'mario@rossi.it', ipAddress: '1.2.3.4' }),
      });
      expect(m.notifier.notifyAdmins).toHaveBeenCalledWith(
        expect.objectContaining({ buildingId: 'b1', requestId: 'req-1' }),
      );
    });

    it('rejects when there is already a pending request for the same email', async () => {
      const m = makeMocks();
      m.token.verify.mockResolvedValue({ buildingId: 'b1', version: 1, expiresAt: new Date() });
      m.prisma.client.buildingAccessRequest.findFirst.mockResolvedValue({ id: 'old' });
      const svc = build(m);
      await expect(svc.createPublic('tk', publicDto(), null)).rejects.toThrow(BadRequestException);
    });

    it('rejects when building inactive', async () => {
      const m = makeMocks();
      m.token.verify.mockResolvedValue({ buildingId: 'b1', version: 1, expiresAt: new Date() });
      m.prisma.client.buildingAccessRequest.findFirst.mockResolvedValue(null);
      m.prisma.client.building.findUnique.mockResolvedValue({ name: 'X', isActive: false });
      const svc = build(m);
      await expect(svc.createPublic('tk', publicDto(), null)).rejects.toThrow(NotFoundException);
    });
  });

  describe('approve', () => {
    function setupOwnedRequest(m: Mocks, status = 'pending'): void {
      m.prisma.client.buildingAccessRequest.findUnique.mockResolvedValue({
        id: 'r1',
        buildingId: 'b1',
        status,
        firstName: 'Mario',
        lastName: 'Rossi',
        email: 'mario@rossi.it',
        phone: null,
        codiceFiscale: null,
        unitLabel: null,
        notes: null,
        processedAt: null,
        processedById: null,
        rejectionReason: null,
        createdCondominoId: null,
        createdAt: new Date('2026-05-05'),
        building: { name: 'Aurora', studioId: STUDIO_ID, isActive: true },
        processedBy: null,
      });
    }

    it('creates a condomino with sendInvite and marks request approved', async () => {
      const m = makeMocks();
      setupOwnedRequest(m);
      m.condomini.create.mockResolvedValue({ id: 'c1' });
      m.prisma.client.buildingAccessRequest.update.mockResolvedValue({});
      const svc = build(m);
      await svc.approve('r1', STUDIO_ID, USER_ID, {});
      expect(m.condomini.create).toHaveBeenCalledWith(
        STUDIO_ID,
        expect.objectContaining({ email: 'mario@rossi.it', sendInvite: true, buildingId: 'b1' }),
      );
      expect(m.prisma.client.buildingAccessRequest.update).toHaveBeenCalledWith({
        where: { id: 'r1' },
        data: expect.objectContaining({
          status: 'approved',
          processedById: USER_ID,
          createdCondominoId: 'c1',
        }),
      });
    });

    it('creates a new unit when newUnit provided', async () => {
      const m = makeMocks();
      setupOwnedRequest(m);
      m.prisma.client.unit.create.mockResolvedValue({ id: 'unit-new' });
      m.condomini.create.mockResolvedValue({ id: 'c1' });
      const svc = build(m);
      await svc.approve('r1', STUDIO_ID, USER_ID, {
        newUnit: { number: '5A', floor: 2, type: 'appartamento', sqm: 90, millesimi: 50 },
      });
      expect(m.prisma.client.unit.create).toHaveBeenCalled();
      expect(m.condomini.create).toHaveBeenCalledWith(
        STUDIO_ID,
        expect.objectContaining({ unitId: 'unit-new', titolo: 'proprietario' }),
      );
    });

    it('rejects when request already processed', async () => {
      const m = makeMocks();
      setupOwnedRequest(m, 'approved');
      const svc = build(m);
      await expect(svc.approve('r1', STUDIO_ID, USER_ID, {})).rejects.toThrow(ConflictException);
    });
  });

  describe('reject', () => {
    it('marks the request rejected with reason', async () => {
      const m = makeMocks();
      m.prisma.client.buildingAccessRequest.findUnique.mockResolvedValue({
        id: 'r1',
        buildingId: 'b1',
        status: 'pending',
        firstName: 'Mario',
        lastName: 'Rossi',
        email: 'm@r.it',
        phone: null,
        codiceFiscale: null,
        unitLabel: null,
        notes: null,
        processedAt: null,
        processedById: null,
        rejectionReason: null,
        createdCondominoId: null,
        createdAt: new Date(),
        building: { name: 'Aurora', studioId: STUDIO_ID, isActive: true },
        processedBy: null,
      });
      m.prisma.client.buildingAccessRequest.update.mockResolvedValue({});
      const svc = build(m);
      await svc.reject('r1', STUDIO_ID, USER_ID, { reason: 'non riconosciuto' });
      expect(m.prisma.client.buildingAccessRequest.update).toHaveBeenCalledWith({
        where: { id: 'r1' },
        data: expect.objectContaining({ status: 'rejected', rejectionReason: 'non riconosciuto' }),
      });
    });
  });
});
