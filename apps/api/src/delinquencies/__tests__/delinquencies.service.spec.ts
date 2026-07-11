jest.mock('../../email/templates/render', () => ({
  renderDelinquencyReminder: jest.fn(() => Promise.resolve('<html>reminder</html>')),
}));

import { NotFoundException, BadRequestException } from '@nestjs/common';
import { DelinquenciesService } from '../delinquencies.service';
import { renderDelinquencyReminder } from '../../email/templates/render';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';
const CONDOMINO_ID = 'c1';

const MOCK_DELINQUENCY = {
  id: 'd1',
  totalOwed: 1500,
  monthsOverdue: 2,
  status: 'delinquent',
  lastPaymentDate: null,
  notificationsSent: 0,
  lastNotificationDate: null,
  unpaidRatesCount: 2,
  condominoId: CONDOMINO_ID,
  buildingId: BUILDING_ID,
  createdAt: new Date('2026-04-01'),
  condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
  building: { id: BUILDING_ID, name: 'Condominio Aurora', studioId: STUDIO_ID },
};

function createMocks() {
  return {
    prisma: {
      client: {
        delinquency: {
          findMany: jest.fn(() => Promise.resolve([MOCK_DELINQUENCY])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_DELINQUENCY)),
          count: jest.fn(() => Promise.resolve(1)),
          groupBy: jest.fn(() => Promise.resolve([])),
          upsert: jest.fn(() => Promise.resolve(MOCK_DELINQUENCY)),
          deleteMany: jest.fn(() => Promise.resolve({ count: 0 })),
          aggregate: jest.fn(() => Promise.resolve({ _sum: { totalOwed: 0 } })),
          update: jest.fn(() => Promise.resolve(MOCK_DELINQUENCY)),
        },
        building: {
          findMany: jest.fn(() =>
            Promise.resolve([{ id: BUILDING_ID, name: 'Condominio Aurora', delinquencyTotal: 0 }]),
          ),
          update: jest.fn(() => Promise.resolve({})),
        },
        studio: {
          findUnique: jest.fn(() => Promise.resolve({ delinquencyReminderDays: 7 })),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: CONDOMINO_ID }])),
          findUnique: jest.fn(() =>
            Promise.resolve({
              id: CONDOMINO_ID,
              user: { id: 'u1', firstName: 'Mario', lastName: 'Rossi', email: 'mario@example.com' },
            }),
          ),
        },
        rate: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('DelinquenciesService', () => {
  let service: DelinquenciesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new DelinquenciesService(mocks.prisma as any, mocks.transactionalEmail as any);
    (renderDelinquencyReminder as jest.Mock).mockClear();
  });

  describe('list', () => {
    it('returns paginated results', async () => {
      const result = await service.list(STUDIO_ID, {});
      expect(result.data).toHaveLength(1);
      const [first] = result.data;
      expect(first?.condominoName).toBe('Mario Rossi');
      expect(result.meta).toHaveProperty('total', 1);
    });

    it('filters by buildingId and status', async () => {
      await service.list(STUDIO_ID, { buildingId: BUILDING_ID, status: 'critical' });
      expect(mocks.prisma.client.delinquency.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            building: { studioId: STUDIO_ID },
            buildingId: BUILDING_ID,
            status: 'critical',
          }),
        }),
      );
    });
  });

  describe('get', () => {
    it('returns delinquency detail', async () => {
      const result = await service.get('d1', STUDIO_ID);
      expect(result.id).toBe('d1');
      expect(result.buildingName).toBe('Condominio Aurora');
      expect(result.totalOwed).toBe(1500);
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.delinquency.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_DELINQUENCY,
        building: { ...MOCK_DELINQUENCY.building, studioId: 'other' },
      });
      await expect(service.get('d1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when not found', async () => {
      (mocks.prisma.client.delinquency.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('d1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSummary', () => {
    it('aggregates delinquencies per building', async () => {
      (mocks.prisma.client.delinquency.groupBy as jest.Mock)
        .mockResolvedValueOnce([{ buildingId: BUILDING_ID, _sum: { totalOwed: 1500 }, _count: { id: 2 } }])
        .mockResolvedValueOnce([{ buildingId: BUILDING_ID, _count: { id: 1 } }]);

      const [summary] = await service.getSummary(STUDIO_ID);
      expect(summary?.buildingId).toBe(BUILDING_ID);
      expect(summary?.totalAmount).toBe(1500);
      expect(summary?.delinquentCount).toBe(2);
      expect(summary?.criticalCount).toBe(1);
    });

    it('returns zero counts when no delinquencies', async () => {
      (mocks.prisma.client.delinquency.groupBy as jest.Mock).mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      const [summary] = await service.getSummary(STUDIO_ID);
      expect(summary?.totalAmount).toBe(0);
      expect(summary?.delinquentCount).toBe(0);
      expect(summary?.criticalCount).toBe(0);
    });
  });

  describe('recomputeForCondomino', () => {
    const today = new Date('2026-04-10');

    it('upserts delinquency when condomino has overdue rates', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        {
          amount: 500,
          paidAmount: 0,
          lateInterestAmount: 0,
          dueDate: new Date('2026-03-01'),
          status: 'unpaid',
          paidDate: null,
        },
      ]);
      (mocks.prisma.client.delinquency.aggregate as jest.Mock).mockResolvedValue({ _sum: { totalOwed: 500 } });

      await service.recomputeForCondomino(CONDOMINO_ID, BUILDING_ID, today);

      expect(mocks.prisma.client.delinquency.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { condominoId_buildingId: { condominoId: CONDOMINO_ID, buildingId: BUILDING_ID } },
          create: expect.objectContaining({ totalOwed: 500, status: 'delinquent' }),
        }),
      );
      expect(mocks.prisma.client.building.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BUILDING_ID },
          data: { delinquencyTotal: 500 },
        }),
      );
    });

    it('deletes delinquency when no overdue rates', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        {
          amount: 500,
          paidAmount: 500,
          lateInterestAmount: 0,
          dueDate: new Date('2026-03-01'),
          status: 'paid',
          paidDate: new Date('2026-03-15'),
        },
      ]);

      await service.recomputeForCondomino(CONDOMINO_ID, BUILDING_ID, today);

      expect(mocks.prisma.client.delinquency.deleteMany).toHaveBeenCalledWith({
        where: { condominoId: CONDOMINO_ID, buildingId: BUILDING_ID },
      });
      expect(mocks.prisma.client.delinquency.upsert).not.toHaveBeenCalled();
    });

    it('records last payment date from paid rates', async () => {
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([
        {
          amount: 500,
          paidAmount: 0,
          lateInterestAmount: 0,
          dueDate: new Date('2026-03-01'),
          status: 'unpaid',
          paidDate: null,
        },
        {
          amount: 500,
          paidAmount: 500,
          lateInterestAmount: 0,
          dueDate: new Date('2026-01-01'),
          status: 'paid',
          paidDate: new Date('2026-01-15'),
        },
      ]);

      await service.recomputeForCondomino(CONDOMINO_ID, BUILDING_ID, today);

      expect(mocks.prisma.client.delinquency.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({ lastPaymentDate: new Date('2026-01-15') }),
        }),
      );
    });
  });

  describe('recomputeForBuilding', () => {
    it('iterates over all active condomini of the building', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([
        { id: 'c1' },
        { id: 'c2' },
        { id: 'c3' },
      ]);
      (mocks.prisma.client.rate.findMany as jest.Mock).mockResolvedValue([]);

      await service.recomputeForBuilding(BUILDING_ID);

      expect(mocks.prisma.client.rate.findMany).toHaveBeenCalledTimes(3);
      expect(mocks.prisma.client.building.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('recomputeAll', () => {
    it('iterates over all active buildings', async () => {
      (mocks.prisma.client.building.findMany as jest.Mock).mockResolvedValue([{ id: 'b1' }, { id: 'b2' }]);
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);

      await service.recomputeAll();

      expect(mocks.prisma.client.condomino.findMany).toHaveBeenCalledTimes(2);
    });
  });

  describe('notify', () => {
    it('sends transactional email reminder and increments notifications counter', async () => {
      const result = await service.notify('d1', STUDIO_ID);

      expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'mario@example.com',
          userId: 'u1',
          notificationType: 'delinquency',
          studioId: STUDIO_ID,
          subject: 'Sollecito pagamento - Condominio Aurora',
          templateSlug: 'delinquency_reminder',
        }),
      );
      expect(mocks.prisma.client.delinquency.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'd1' },
          data: expect.objectContaining({
            notificationsSent: { increment: 1 },
          }),
        }),
      );
      expect(result.jobId).toBe('job-1');
    });

    it('does not increment counter when user opted out (send returns null)', async () => {
      (mocks.transactionalEmail.send as jest.Mock).mockResolvedValueOnce(null);
      const result = await service.notify('d1', STUDIO_ID);
      expect(mocks.prisma.client.delinquency.update).not.toHaveBeenCalled();
      expect(result.jobId).toBe('');
    });

    it('throws BadRequestException when condomino email is missing', async () => {
      (mocks.prisma.client.condomino.findUnique as jest.Mock).mockResolvedValue({
        id: CONDOMINO_ID,
        user: { firstName: 'Mario', lastName: 'Rossi', email: null },
      });
      await expect(service.notify('d1', STUDIO_ID)).rejects.toThrow(BadRequestException);
      expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.delinquency.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_DELINQUENCY,
        building: { ...MOCK_DELINQUENCY.building, studioId: 'other' },
      });
      await expect(service.notify('d1', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('notifyDueForBuilding', () => {
    it('notifies all warning/critical delinquencies above threshold and returns sent count', async () => {
      (mocks.prisma.client.delinquency.findMany as jest.Mock).mockResolvedValue([{ id: 'd1' }, { id: 'd2' }]);
      const notifySpy = jest.spyOn(service, 'notify').mockResolvedValue({ jobId: 'job-1' });

      const sent = await service.notifyDueForBuilding(BUILDING_ID, STUDIO_ID);

      expect(sent).toBe(2);
      expect(notifySpy).toHaveBeenCalledTimes(2);
      expect(notifySpy).toHaveBeenCalledWith('d1', STUDIO_ID);
      expect(notifySpy).toHaveBeenCalledWith('d2', STUDIO_ID);
    });

    it('queries warning/critical statuses with studio-configured threshold', async () => {
      await service.notifyDueForBuilding(BUILDING_ID, STUDIO_ID);
      expect(mocks.prisma.client.studio.findUnique).toHaveBeenCalledWith({
        where: { id: STUDIO_ID },
        select: { delinquencyReminderDays: true },
      });
      expect(mocks.prisma.client.delinquency.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            buildingId: BUILDING_ID,
            status: { in: ['warning', 'critical'] },
          }),
        }),
      );
    });

    it('uses 7-day fallback when studio is missing', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValueOnce(null);
      const before = Date.now();
      await service.notifyDueForBuilding(BUILDING_ID, STUDIO_ID);
      const call = (mocks.prisma.client.delinquency.findMany as jest.Mock).mock.calls.at(-1)?.[0] as
        | { where: { OR: { lastNotificationDate: { lte?: Date } | null }[] } }
        | undefined;
      const cutoff = call?.where.OR.find((cond) => cond.lastNotificationDate && 'lte' in cond.lastNotificationDate)
        ?.lastNotificationDate?.lte;
      expect(cutoff).toBeInstanceOf(Date);
      const days = (before - (cutoff as Date).getTime()) / (24 * 60 * 60 * 1000);
      expect(days).toBeGreaterThanOrEqual(6.9);
      expect(days).toBeLessThanOrEqual(7.1);
    });

    it('honors a custom studio threshold (e.g. 14 days)', async () => {
      (mocks.prisma.client.studio.findUnique as jest.Mock).mockResolvedValueOnce({ delinquencyReminderDays: 14 });
      const before = Date.now();
      await service.notifyDueForBuilding(BUILDING_ID, STUDIO_ID);
      const call = (mocks.prisma.client.delinquency.findMany as jest.Mock).mock.calls.at(-1)?.[0] as
        | { where: { OR: { lastNotificationDate: { lte?: Date } | null }[] } }
        | undefined;
      const cutoff = call?.where.OR.find((cond) => cond.lastNotificationDate && 'lte' in cond.lastNotificationDate)
        ?.lastNotificationDate?.lte;
      const days = (before - (cutoff as Date).getTime()) / (24 * 60 * 60 * 1000);
      expect(days).toBeGreaterThanOrEqual(13.9);
      expect(days).toBeLessThanOrEqual(14.1);
    });

    it('continues when notify throws and counts only successful sends', async () => {
      (mocks.prisma.client.delinquency.findMany as jest.Mock).mockResolvedValue([{ id: 'd1' }, { id: 'd2' }]);
      jest.spyOn(service, 'notify').mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce({ jobId: 'job-2' });

      const sent = await service.notifyDueForBuilding(BUILDING_ID, STUDIO_ID);

      expect(sent).toBe(1);
    });
  });

  describe('syncBuildingDelinquencyTotal', () => {
    it('updates building delinquencyTotal from aggregate sum', async () => {
      (mocks.prisma.client.delinquency.aggregate as jest.Mock).mockResolvedValue({
        _sum: { totalOwed: 3200 },
      });

      await service.syncBuildingDelinquencyTotal(BUILDING_ID);

      expect(mocks.prisma.client.building.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: BUILDING_ID },
          data: { delinquencyTotal: 3200 },
        }),
      );
    });

    it('sets zero when no delinquencies exist', async () => {
      (mocks.prisma.client.delinquency.aggregate as jest.Mock).mockResolvedValue({
        _sum: { totalOwed: null },
      });

      await service.syncBuildingDelinquencyTotal(BUILDING_ID);

      expect(mocks.prisma.client.building.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { delinquencyTotal: 0 },
        }),
      );
    });
  });
});
