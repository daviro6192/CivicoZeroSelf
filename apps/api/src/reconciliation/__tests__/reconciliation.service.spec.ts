jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { ReconciliationService } from '../reconciliation.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true };

const MOCK_MOVEMENT = {
  id: 'm1',
  date: new Date('2026-06-25'),
  amount: 1220,
  sign: 'uscita',
  description: 'Pagamento FT 42/2026 Pulizie Splendide',
  counterpart: null,
  iban: null,
  reconciled: false,
  importBatch: 'batch1',
  fileName: null,
  fingerprint: 'fp1',
  studioId: 'st1',
  buildingId: 'b1',
  building: { name: 'Aurora' },
  createdAt: new Date('2026-06-25T10:00:00Z'),
};

const MOCK_INVOICE = {
  id: 'i1',
  number: '42/2026',
  issueDate: new Date('2026-06-15'),
  amount: 1220,
  state: 'acquired',
  status: 'unpaid',
  isActive: true,
  buildingId: 'b1',
  supplierId: 's1',
  supplierName: null,
  supplier: { company: 'Pulizie Splendide Srl' },
};

const MOCK_RATE = {
  id: 'r1',
  buildingId: 'b1',
  year: 2026,
  quarter: 'Q2',
  amount: 525,
  paidAmount: 0,
  lateInterestAmount: 0,
  unit: {
    number: 'A1',
    unitCondomini: [{ condomino: { user: { firstName: 'Mario', lastName: 'Ferrari' } } }],
  },
};

const MOCK_ACCOUNTS = [
  { id: 'acc-banca', code: '1.02' },
  { id: 'acc-crediti', code: '1.10' },
  { id: 'acc-erario', code: '2.02' },
  { id: 'acc-spese-banca', code: '5.50' },
  { id: 'acc-altri', code: '5.90' },
];

function createMocks() {
  const txClient = {
    bankMovementMatch: {
      create: jest.fn(() => Promise.resolve({ id: 'match1' })),
      aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: 0 } })),
    },
    bankMovement: { update: jest.fn(() => Promise.resolve({})) },
    invoice: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
      update: jest.fn(() => Promise.resolve({})),
    },
    rate: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_RATE)),
      update: jest.fn(() => Promise.resolve({})),
    },
    account: {
      count: jest.fn(() => Promise.resolve(MOCK_ACCOUNTS.length)),
      findMany: jest.fn(() => Promise.resolve(MOCK_ACCOUNTS)),
    },
    building: { findUnique: jest.fn(() => Promise.resolve({ fiscalYearStartMonth: 1 })) },
    withholdingDebt: { createMany: jest.fn(() => Promise.resolve({ count: 1 })) },
  };
  return {
    txClient,
    journal: { postEntry: jest.fn(() => Promise.resolve({})) },
    f24State: { notifyThresholdCrossing: jest.fn(() => Promise.resolve()) },
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        bankMovement: {
          findMany: jest.fn(() => Promise.resolve([MOCK_MOVEMENT])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_MOVEMENT)),
        },
        invoice: { findMany: jest.fn(() => Promise.resolve([MOCK_INVOICE])) },
        rate: { findMany: jest.fn(() => Promise.resolve([MOCK_RATE])) },
        bankMovementMatch: {
          groupBy: jest.fn(() => Promise.resolve([])),
        },
        $transaction: jest.fn((fn: (tx: typeof txClient) => Promise<unknown>) => fn(txClient)),
      },
    },
  };
}

describe('ReconciliationService', () => {
  let service: ReconciliationService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new ReconciliationService(mocks.prisma as never, mocks.journal as never, mocks.f24State as never);
  });

  describe('getDashboard', () => {
    it('classifies movements and lists unmatched documents', async () => {
      const result = await service.getDashboard('st1', 'b1');
      expect(result.movements).toHaveLength(1);
      expect(result.movements[0]?.severity).toBe('green');
      expect(result.movements[0]?.proposals[0]?.targets[0]?.invoiceId).toBe('i1');
      expect(result.unmatchedInvoices).toEqual([
        expect.objectContaining({ id: 'i1', number: '42/2026', residual: 1220 }),
      ]);
      expect(result.openRates).toEqual([expect.objectContaining({ id: 'r1', residual: 525 })]);
    });

    it('subtracts confirmed matches from invoice residuals', async () => {
      (mocks.prisma.client.bankMovementMatch.groupBy as jest.Mock).mockResolvedValueOnce([
        { invoiceId: 'i1', _sum: { amount: 1220 } },
      ]);
      const result = await service.getDashboard('st1', 'b1');
      expect(result.unmatchedInvoices).toHaveLength(0);
    });

    it('nets the ritenuta out of the invoice residual', async () => {
      (mocks.prisma.client.invoice.findMany as jest.Mock).mockResolvedValueOnce([
        { ...MOCK_INVOICE, ritenutaAmount: 220 },
      ]);
      const result = await service.getDashboard('st1', 'b1');
      expect(result.unmatchedInvoices[0]?.residual).toBe(1000);
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({
        ...MOCK_BUILDING,
        studioId: 'other',
      } as never);
      await expect(service.getDashboard('st1', 'b1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('confirm', () => {
    it('creates match rows, locks the movement and settles the invoice in full', async () => {
      await service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1220 }] });
      expect(mocks.txClient.bankMovementMatch.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ movementId: 'm1', invoiceId: 'i1', amount: 1220 }),
      });
      expect(mocks.txClient.invoice.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'paid', paymentMethod: 'riconciliazione' }),
        }),
      );
      expect(mocks.txClient.bankMovement.update).toHaveBeenCalledWith({
        where: { id: 'm1' },
        data: { reconciled: true },
      });
    });

    it('posts a locked journal entry for the confirmed movement', async () => {
      await service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1220 }] });
      const call = (mocks.journal.postEntry as jest.Mock).mock.calls[0] as [
        unknown,
        { sourceType: string; sourceId: string; lockedAt?: Date },
      ];
      expect(call[0]).toBe(mocks.txClient);
      expect(call[1].sourceType).toBe('reconciliation');
      expect(call[1].sourceId).toBe('m1');
      expect(call[1].lockedAt).toBeInstanceOf(Date);
    });

    it('settles a ritenuta invoice at the netto and records the withholding debt', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        amount: 1000,
      } as never);
      (mocks.txClient.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_INVOICE,
        ritenutaAmount: 220,
        ritenutaType: 20,
      });
      await service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1000 }] });
      expect(mocks.txClient.invoice.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'paid' }) }),
      );
      expect(mocks.txClient.withholdingDebt.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ invoiceId: 'i1', amount: 220, ritenutaType: 20 })],
      });
      expect(mocks.f24State.notifyThresholdCrossing).toHaveBeenCalledWith('b1', 220);
    });

    it('keeps the invoice unpaid on a partial allocation across two movements', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        amount: 600,
      } as never);
      await service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 600 }] });
      expect(mocks.txClient.invoice.update).not.toHaveBeenCalled();
      expect(mocks.txClient.bankMovementMatch.create).toHaveBeenCalled();
    });

    it('supports one movement covering multiple invoices', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        amount: 1600,
      } as never);
      (mocks.txClient.invoice.findUnique as jest.Mock)
        .mockResolvedValueOnce(MOCK_INVOICE)
        .mockResolvedValueOnce({ ...MOCK_INVOICE, id: 'i2', amount: 380 });
      await service.confirm('st1', {
        movementId: 'm1',
        matches: [
          { invoiceId: 'i1', amount: 1220 },
          { invoiceId: 'i2', amount: 380 },
        ],
      });
      expect(mocks.txClient.bankMovementMatch.create).toHaveBeenCalledTimes(2);
    });

    it('applies rate payments for entrate movements', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        sign: 'entrata',
        amount: 525,
      } as never);
      await service.confirm('st1', { movementId: 'm1', matches: [{ rateId: 'r1', amount: 525 }] });
      expect(mocks.txClient.rate.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ paidAmount: 525, status: 'paid' }) }),
      );
    });

    it('accepts a quick account entry for unmatched movements (rosso)', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        amount: 5.5,
        description: 'Canone conto',
      } as never);
      await service.confirm('st1', { movementId: 'm1', matches: [{ accountCode: '5.50', amount: 5.5 }] });
      expect(mocks.txClient.bankMovementMatch.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ accountCode: '5.50', amount: 5.5 }),
      });
    });

    it('rejects allocations that do not cover the movement', async () => {
      await expect(
        service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1000 }] }),
      ).rejects.toThrow('MATCHES_MUST_COVER_MOVEMENT');
    });

    it('rejects allocations above the invoice residual', async () => {
      (mocks.txClient.bankMovementMatch.aggregate as jest.Mock).mockResolvedValueOnce({ _sum: { amount: 700 } });
      await expect(
        service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1220 }] }),
      ).rejects.toThrow('MATCH_EXCEEDS_INVOICE_RESIDUAL');
    });

    it('rejects lines with zero or multiple targets', async () => {
      await expect(service.confirm('st1', { movementId: 'm1', matches: [{ amount: 1220 }] })).rejects.toThrow(
        'MATCH_TARGET_AMBIGUOUS',
      );
      await expect(
        service.confirm('st1', {
          movementId: 'm1',
          matches: [{ invoiceId: 'i1', rateId: 'r1', amount: 1220 }],
        }),
      ).rejects.toThrow('MATCH_TARGET_AMBIGUOUS');
    });

    it('rejects rate matches on uscita movements', async () => {
      await expect(
        service.confirm('st1', { movementId: 'm1', matches: [{ rateId: 'r1', amount: 1220 }] }),
      ).rejects.toThrow('RATE_MATCH_REQUIRES_ENTRATA');
    });

    it('rejects already reconciled movements', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        reconciled: true,
      } as never);
      await expect(
        service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1220 }] }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects unassigned movements', async () => {
      mocks.prisma.client.bankMovement.findUnique.mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        buildingId: null,
      } as never);
      await expect(
        service.confirm('st1', { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 1220 }] }),
      ).rejects.toThrow('MOVEMENT_UNASSIGNED');
    });

    it('rejects an empty match list', async () => {
      await expect(service.confirm('st1', { movementId: 'm1', matches: [] })).rejects.toThrow(BadRequestException);
    });
  });
});
