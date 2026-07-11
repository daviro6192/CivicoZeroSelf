import { approveAnnualReportIfExists, lockBalanceSheetsForBuilding } from './assemblies.complete.helpers';

describe('assemblies.complete.helpers', () => {
  describe('approveAnnualReportIfExists', () => {
    it('does nothing when annual report missing', async () => {
      const prisma = {
        client: {
          annualReport: {
            findUnique: jest.fn().mockResolvedValue(null),
            update: jest.fn(),
          },
        },
      } as unknown as Parameters<typeof approveAnnualReportIfExists>[0];
      await approveAnnualReportIfExists(prisma, 'unknown-id');
      expect(
        (prisma as unknown as { client: { annualReport: { update: jest.Mock } } }).client.annualReport.update,
      ).not.toHaveBeenCalled();
    });

    it('updates annual report when it exists', async () => {
      const update = jest.fn().mockResolvedValue({});
      const prisma = {
        client: {
          annualReport: {
            findUnique: jest.fn().mockResolvedValue({ id: 'r1', status: 'draft' }),
            update,
          },
        },
      } as unknown as Parameters<typeof approveAnnualReportIfExists>[0];
      await approveAnnualReportIfExists(prisma, 'r1');
      expect(update).toHaveBeenCalledWith({ where: { id: 'r1' }, data: { status: 'approved' } });
    });
  });

  describe('lockBalanceSheetsForBuilding', () => {
    it('updates all unlocked balance sheets for the building', async () => {
      const updateMany = jest.fn().mockResolvedValue({ count: 2 });
      const prisma = {
        client: { balanceSheet: { updateMany } },
      } as unknown as Parameters<typeof lockBalanceSheetsForBuilding>[0];
      await lockBalanceSheetsForBuilding(prisma, 'b1', 'u1');
      expect(updateMany).toHaveBeenCalledWith({
        where: { buildingId: 'b1', lockedAt: null },
        data: expect.objectContaining({ lockedById: 'u1', lockedReason: 'Approvato in assemblea' }),
      });
    });
  });
});
