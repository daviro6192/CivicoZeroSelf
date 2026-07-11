import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { CreditNotesService } from '../credit-notes.service';

const MOCK_BUILDING = { id: 'b1', name: 'Aurora', studioId: 'st1' };
const MOCK_UNIT = { id: 'u1', number: '1A', buildingId: 'b1' };
const MOCK_UNIT_CONDOMINO = {
  condominoId: 'c1',
  unitId: 'u1',
  titolo: 'proprietario',
  condomino: {
    id: 'c1',
    user: { id: 'usr1', firstName: 'Mario', lastName: 'Rossi', email: 'mario@test.it' },
  },
};

const MOCK_RATE = {
  id: 'r1',
  unitId: 'u1',
  buildingId: 'b1',
  amount: 1000,
  paidAmount: 200,
  lateInterestAmount: 0,
  status: 'partially_paid',
  paidDate: null,
};

const MOCK_NOTE = {
  id: 'cn1',
  amount: 100,
  description: 'rimborso',
  type: 'refund',
  unitId: 'u1',
  buildingId: 'b1',
  rateId: null,
  transactionId: 'tx1',
  voidedAt: null,
  createdAt: new Date('2026-04-01'),
  condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
  building: { studioId: 'st1' },
};

function createMocks() {
  const txClient = {
    transaction: {
      create: jest.fn(() => Promise.resolve({ id: 'tx1' })),
      update: jest.fn(() => Promise.resolve({})),
    },
    creditNote: {
      create: jest.fn(() => Promise.resolve(MOCK_NOTE)),
      update: jest.fn(() => Promise.resolve(MOCK_NOTE)),
    },
    rate: {
      findUnique: jest.fn(() => Promise.resolve(MOCK_RATE)),
      update: jest.fn(() => Promise.resolve(MOCK_RATE)),
    },
    account: {
      count: jest.fn(() => Promise.resolve(30)),
      findMany: jest.fn(() =>
        Promise.resolve([
          { id: 'a-note-credito', code: '4.04' },
          { id: 'a-crediti', code: '1.10' },
        ]),
      ),
    },
    journalEntry: {
      findFirst: jest.fn(() => Promise.resolve(null)),
    },
  };
  return {
    txClient,
    prisma: {
      client: {
        creditNote: {
          findMany: jest.fn(() => Promise.resolve([MOCK_NOTE])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_NOTE)),
          count: jest.fn(() => Promise.resolve(1)),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        unit: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_UNIT)),
        },
        unitCondomino: {
          findMany: jest.fn(() => Promise.resolve([MOCK_UNIT_CONDOMINO])),
        },
        rate: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_RATE)),
        },
        $transaction: jest.fn((cb: (tx: typeof txClient) => Promise<unknown>) => cb(txClient)),
      },
    },
    delinquenciesService: {
      recomputeForCondomino: jest.fn(() => Promise.resolve()),
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
    journal: {
      postEntry: jest.fn(() => Promise.resolve({})),
    },
  };
}

describe('CreditNotesService', () => {
  let service: CreditNotesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CreditNotesService(
      mocks.prisma as never,
      mocks.delinquenciesService as never,
      mocks.transactionalEmail as never,
      mocks.journal as never,
    );
  });

  describe('list', () => {
    it('returns paginated credit notes excluding voided by default', async () => {
      const result = await service.list('st1', {});
      expect(result.data).toHaveLength(1);
      expect(mocks.prisma.client.creditNote.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ voidedAt: null }) }),
      );
    });

    it('includes voided when flag set', async () => {
      await service.list('st1', { includeVoided: true });
      const call = (mocks.prisma.client.creditNote.findMany as jest.Mock).mock.calls[0][0];
      expect(call.where.voidedAt).toBeUndefined();
    });
  });

  describe('create', () => {
    it('creates note and journal entry without rate update when no rateId', async () => {
      await service.create('st1', {
        amount: 100,
        description: 'rimborso',
        unitId: 'u1',
        buildingId: 'b1',
        type: 'refund' as never,
      });
      expect(mocks.txClient.creditNote.create).toHaveBeenCalled();
      expect(mocks.txClient.rate.update).not.toHaveBeenCalled();
      const args = (mocks.journal.postEntry as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
      expect(args.sourceType).toBe('credit_note');
      expect(args.sourceId).toBe('cn1');
      expect(args.lines).toEqual([
        { accountId: 'a-note-credito', debit: 100 },
        { accountId: 'a-crediti', credit: 100 },
      ]);
    });

    it('updates rate paidAmount and recomputes status when rateId set', async () => {
      await service.create('st1', {
        amount: 100,
        description: 'conguaglio',
        unitId: 'u1',
        buildingId: 'b1',
        type: 'adjustment' as never,
        rateId: 'r1',
      });
      expect(mocks.txClient.rate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'r1' },
          data: expect.objectContaining({ paidAmount: 300, status: 'partially_paid' }),
        }),
      );
    });

    it('marks rate as paid when remainder fully covered', async () => {
      (mocks.prisma.client.rate.findUnique as jest.Mock).mockResolvedValue(MOCK_RATE);
      (mocks.txClient.rate.findUnique as jest.Mock).mockResolvedValue(MOCK_RATE);
      await service.create('st1', {
        amount: 800,
        description: 'saldo finale',
        unitId: 'u1',
        buildingId: 'b1',
        type: 'correction' as never,
        rateId: 'r1',
      });
      const updateCall = (mocks.txClient.rate.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.paidAmount).toBe(1000);
      expect(updateCall.data.status).toBe('paid');
    });

    it('throws BadRequestException when amount exceeds rate remainder', async () => {
      await expect(
        service.create('st1', {
          amount: 5000,
          description: 'troppo',
          unitId: 'u1',
          buildingId: 'b1',
          type: 'refund' as never,
          rateId: 'r1',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when building belongs to other studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_BUILDING, studioId: 'other' });
      await expect(
        service.create('st1', {
          amount: 100,
          description: 'x',
          unitId: 'u1',
          buildingId: 'b1',
          type: 'refund' as never,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('triggers delinquencies recompute after creation', async () => {
      await service.create('st1', {
        amount: 100,
        description: 'rimborso',
        unitId: 'u1',
        buildingId: 'b1',
        type: 'refund' as never,
      });
      expect(mocks.delinquenciesService.recomputeForCondomino).toHaveBeenCalledWith('c1', 'b1');
    });
  });

  describe('void', () => {
    it('marks note as voided and deactivates legacy transaction', async () => {
      await service.void('cn1', 'st1');
      expect(mocks.txClient.creditNote.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ voidedAt: expect.any(Date) }) }),
      );
      expect(mocks.txClient.transaction.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'tx1' }, data: { isActive: false } }),
      );
    });

    it('posts a storno entry when a journal entry exists for the note', async () => {
      (mocks.txClient.journalEntry.findFirst as jest.Mock).mockResolvedValue({
        id: 'e1',
        reversedBy: null,
        lines: [
          { accountId: 'a-note-credito', debit: 100, credit: 0 },
          { accountId: 'a-crediti', debit: 0, credit: 100 },
        ],
      });
      await service.void('cn1', 'st1');
      const args = (mocks.journal.postEntry as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
      expect(args.reversalOfId).toBe('e1');
      expect(args.lines).toEqual([
        { accountId: 'a-note-credito', debit: 0, credit: 100 },
        { accountId: 'a-crediti', debit: 100, credit: 0 },
      ]);
    });

    it('skips the storno when the entry was already reversed', async () => {
      (mocks.txClient.journalEntry.findFirst as jest.Mock).mockResolvedValue({
        id: 'e1',
        reversedBy: { id: 'e2' },
        lines: [],
      });
      await service.void('cn1', 'st1');
      expect(mocks.journal.postEntry).not.toHaveBeenCalled();
    });

    it('reverts paidAmount on linked rate', async () => {
      const noteWithRate = { ...MOCK_NOTE, rateId: 'r1' };
      (mocks.prisma.client.creditNote.findUnique as jest.Mock).mockResolvedValue(noteWithRate);
      (mocks.txClient.rate.findUnique as jest.Mock).mockResolvedValue({ ...MOCK_RATE, paidAmount: 300 });
      await service.void('cn1', 'st1');
      const updateCall = (mocks.txClient.rate.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.paidAmount).toBe(200);
      expect(updateCall.data.status).toBe('partially_paid');
    });

    it('throws ConflictException when already voided', async () => {
      (mocks.prisma.client.creditNote.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_NOTE,
        voidedAt: new Date(),
      });
      await expect(service.void('cn1', 'st1')).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException for wrong studio', async () => {
      (mocks.prisma.client.creditNote.findUnique as jest.Mock).mockResolvedValue({
        ...MOCK_NOTE,
        building: { studioId: 'other' },
      });
      await expect(service.void('cn1', 'st1')).rejects.toThrow(NotFoundException);
    });
  });
});
