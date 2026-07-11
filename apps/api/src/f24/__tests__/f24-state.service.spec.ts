jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { NotFoundException, ConflictException } from '@nestjs/common';
import { F24StateService } from '../f24-state.service';

const MOCK_F24 = {
  id: 'f1',
  buildingId: 'b1',
  dueDate: new Date(Date.UTC(2026, 7, 16)),
  state: 'to_download',
  totalAmount: 240,
  paidAt: null,
  tracciato: 'X',
  pdfDocumentId: 'doc1',
  createdAt: new Date('2026-07-03T10:00:00Z'),
  building: { name: 'QA Olimpo', studioId: 'st1' },
  lines: [],
  _count: { withholdingDebts: 2 },
};

function createMocks() {
  return {
    f24Service: { threshold: jest.fn(() => 250) },
    notifications: { create: jest.fn(() => Promise.resolve({})) },
    prisma: {
      client: {
        f24Model: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_F24)),
          findMany: jest.fn(() => Promise.resolve([MOCK_F24])),
          update: jest.fn(() => Promise.resolve({ ...MOCK_F24, state: 'downloaded' })),
        },
        withholdingDebt: { aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: 300 } })) },
        building: { findUnique: jest.fn(() => Promise.resolve({ name: 'QA Olimpo', studioId: 'st1' })) },
        user: {
          findMany: jest.fn(() => Promise.resolve([{ id: 'admin1' }, { id: 'admin2' }])),
        },
      },
    },
  };
}

describe('F24StateService', () => {
  let service: F24StateService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new F24StateService(mocks.prisma as never, mocks.f24Service as never, mocks.notifications as never);
  });

  describe('markDownloaded', () => {
    it('moves to_download to downloaded', async () => {
      const result = await service.markDownloaded('f1', 'st1');
      expect(mocks.prisma.client.f24Model.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { state: 'downloaded' } }),
      );
      expect(result.state).toBe('downloaded');
    });

    it('is idempotent on later states', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({ ...MOCK_F24, state: 'paid' });
      await service.markDownloaded('f1', 'st1');
      expect(mocks.prisma.client.f24Model.update).not.toHaveBeenCalled();
    });
  });

  describe('markPaid', () => {
    it('marks the f24 as paid with the provided date', async () => {
      await service.markPaid('f1', 'st1', { paidDate: '2026-08-14' });
      const update = (mocks.prisma.client.f24Model.update as jest.Mock).mock.calls[0][0] as {
        data: { state: string; paidAt: Date };
      };
      expect(update.data.state).toBe('paid');
      expect(update.data.paidAt.toISOString().slice(0, 10)).toBe('2026-08-14');
    });

    it('rejects an already paid f24', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({ ...MOCK_F24, state: 'paid' });
      await expect(service.markPaid('f1', 'st1', {})).rejects.toThrow(ConflictException);
    });

    it('rejects f24 of another studio', async () => {
      (mocks.prisma.client.f24Model.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_F24,
        building: { name: 'X', studioId: 'other' },
      });
      await expect(service.markPaid('f1', 'st1', {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAlerts', () => {
    it('splits unpaid f24 between overdue and due soon', async () => {
      const future = new Date(todayPlusDays(3));
      (mocks.prisma.client.f24Model.findMany as jest.Mock).mockResolvedValueOnce([
        { ...MOCK_F24, dueDate: new Date(Date.UTC(2026, 0, 16)) },
        { ...MOCK_F24, id: 'f2', dueDate: future },
      ]);
      const result = await service.getAlerts('st1');
      expect(result.overdue.map((f) => f.id)).toEqual(['f1']);
      expect(result.dueSoon.map((f) => f.id)).toEqual(['f2']);
    });
  });

  describe('notifyThresholdCrossing', () => {
    it('notifies the studio admins when the threshold is crossed', async () => {
      await service.notifyThresholdCrossing('b1', 100); // 300 after, 200 before
      expect(mocks.notifications.create).toHaveBeenCalledTimes(2);
      expect(mocks.notifications.create).toHaveBeenCalledWith(
        'admin1',
        expect.objectContaining({ type: 'payment', title: 'Ritenute sopra soglia' }),
      );
    });

    it('stays silent when the total was already above threshold', async () => {
      await service.notifyThresholdCrossing('b1', 20); // 300 after, 280 before
      expect(mocks.notifications.create).not.toHaveBeenCalled();
    });

    it('stays silent below threshold or without new withholdings', async () => {
      (mocks.prisma.client.withholdingDebt.aggregate as jest.Mock).mockResolvedValueOnce({
        _sum: { amount: 100 },
      });
      await service.notifyThresholdCrossing('b1', 50);
      await service.notifyThresholdCrossing('b1', 0);
      expect(mocks.notifications.create).not.toHaveBeenCalled();
    });
  });
});

function todayPlusDays(days: number): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days);
}
