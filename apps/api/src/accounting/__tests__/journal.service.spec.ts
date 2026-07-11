import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { JournalService, normalizeLines } from '../journal.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', fiscalYearStartMonth: 1 };

const MOCK_ACCOUNTS = [
  { id: 'a1', buildingId: 'b1', isActive: true, _count: { children: 0 } },
  { id: 'a2', buildingId: 'b1', isActive: true, _count: { children: 0 } },
];

const MOCK_ENTRY = {
  id: 'e1',
  date: new Date('2026-03-15'),
  description: 'Fattura pulizie marzo',
  buildingId: 'b1',
  fiscalYear: 2026,
  sourceType: 'manual',
  sourceId: null,
  lockedAt: null,
  reversalOfId: null,
  reversedBy: null,
  createdAt: new Date('2026-03-15T10:00:00Z'),
  building: { studioId: 'st1' },
  lines: [
    { id: 'l1', accountId: 'a1', debit: 250, credit: 0, account: { code: '5.10', name: 'Pulizie' } },
    { id: 'l2', accountId: 'a2', debit: 0, credit: 250, account: { code: '1.02', name: 'Banca c/c' } },
  ],
};

const BALANCED_LINES = [
  { accountId: 'a1', debit: 250 },
  { accountId: 'a2', credit: 250 },
];

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        account: {
          findMany: jest.fn(() => Promise.resolve(MOCK_ACCOUNTS)),
        },
        journalEntry: {
          findMany: jest.fn(() => Promise.resolve([MOCK_ENTRY])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_ENTRY)),
          count: jest.fn(() => Promise.resolve(1)),
          create: jest.fn(() => Promise.resolve(MOCK_ENTRY)),
          update: jest.fn(() => Promise.resolve(MOCK_ENTRY)),
          delete: jest.fn(() => Promise.resolve(MOCK_ENTRY)),
        },
      },
    },
  };
}

describe('normalizeLines', () => {
  it('accepts balanced lines and normalizes amounts to two decimals', () => {
    const lines = normalizeLines([
      { accountId: 'a1', debit: 100.005 },
      { accountId: 'a2', credit: 100.005 },
    ]);
    expect(lines[0]?.debit).toBe(100.01);
    expect(lines[1]?.credit).toBe(100.01);
  });

  it('rejects less than two lines', () => {
    expect(() => normalizeLines([{ accountId: 'a1', debit: 100 }])).toThrow(BadRequestException);
  });

  it('rejects unbalanced totals (dare must equal avere)', () => {
    expect(() =>
      normalizeLines([
        { accountId: 'a1', debit: 100 },
        { accountId: 'a2', credit: 99.99 },
      ]),
    ).toThrow('UNBALANCED_ENTRY');
  });

  it('rejects a line with both debit and credit', () => {
    expect(() =>
      normalizeLines([
        { accountId: 'a1', debit: 100, credit: 100 },
        { accountId: 'a2', credit: 0 },
      ]),
    ).toThrow('LINE_REQUIRES_DEBIT_XOR_CREDIT');
  });

  it('rejects a line with neither debit nor credit', () => {
    expect(() => normalizeLines([{ accountId: 'a1' }, { accountId: 'a2', credit: 100 }])).toThrow(
      'LINE_REQUIRES_DEBIT_XOR_CREDIT',
    );
  });

  it('rejects negative amounts', () => {
    expect(() =>
      normalizeLines([
        { accountId: 'a1', debit: -100 },
        { accountId: 'a2', credit: -100 },
      ]),
    ).toThrow(BadRequestException);
  });
});

describe('JournalService', () => {
  let service: JournalService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new JournalService(mocks.prisma as never);
  });

  describe('post', () => {
    const dto = { buildingId: 'b1', date: '2026-03-15', description: 'Fattura pulizie', lines: BALANCED_LINES };

    it('posts a balanced entry with computed fiscal year', async () => {
      const result = await service.post('st1', dto);
      expect(result.id).toBe('e1');
      const args = (mocks.prisma.client.journalEntry.create as jest.Mock).mock.calls[0][0] as {
        data: Record<string, unknown>;
      };
      expect(args.data.fiscalYear).toBe(2026);
      expect(args.data.sourceType).toBe('manual');
      expect((args.data.lines as { create: unknown[] }).create).toHaveLength(2);
    });

    it('honors the fiscal year override', async () => {
      await service.post('st1', { ...dto, fiscalYear: 2025 });
      const args = (mocks.prisma.client.journalEntry.create as jest.Mock).mock.calls[0][0] as {
        data: Record<string, unknown>;
      };
      expect(args.data.fiscalYear).toBe(2025);
    });

    it('rejects unbalanced entries', async () => {
      await expect(
        service.post('st1', {
          ...dto,
          lines: [
            { accountId: 'a1', debit: 100 },
            { accountId: 'a2', credit: 50 },
          ],
        }),
      ).rejects.toThrow('UNBALANCED_ENTRY');
      expect(mocks.prisma.client.journalEntry.create).not.toHaveBeenCalled();
    });

    it('rejects accounts outside the building', async () => {
      mocks.prisma.client.account.findMany.mockResolvedValueOnce([MOCK_ACCOUNTS[0]] as never);
      await expect(service.post('st1', dto)).rejects.toThrow('ACCOUNT_NOT_FOUND');
    });

    it('rejects posting on group accounts', async () => {
      mocks.prisma.client.account.findMany.mockResolvedValueOnce([
        MOCK_ACCOUNTS[0],
        { ...MOCK_ACCOUNTS[1], _count: { children: 2 } },
      ] as never);
      await expect(service.post('st1', dto)).rejects.toThrow('ACCOUNT_NOT_POSTABLE');
    });

    it('rejects buildings of another studio', async () => {
      await expect(service.post('other', dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('list', () => {
    it('scopes by building and maps entries', async () => {
      const result = await service.list('st1', { buildingId: 'b1' });
      expect(result.data).toHaveLength(1);
      expect(result.data[0]?.totalDebit).toBe(250);
    });

    it('applies fiscal year, source type and account filters', async () => {
      await service.list('st1', {
        buildingId: 'b1',
        fiscalYear: 2026,
        sourceType: 'manual',
        accountId: 'a1',
      } as never);
      const args = (mocks.prisma.client.journalEntry.findMany as jest.Mock).mock.calls[0][0] as {
        where: Record<string, unknown>;
      };
      expect(args.where.fiscalYear).toBe(2026);
      expect(args.where.sourceType).toBe('manual');
      expect(args.where.lines).toEqual({ some: { accountId: 'a1' } });
    });
  });

  describe('lock', () => {
    it('locks an unlocked entry', async () => {
      await service.lock('e1', 'st1');
      const args = (mocks.prisma.client.journalEntry.update as jest.Mock).mock.calls[0][0] as {
        data: { lockedAt: Date };
      };
      expect(args.data.lockedAt).toBeInstanceOf(Date);
    });

    it('rejects locking twice', async () => {
      mocks.prisma.client.journalEntry.findUnique.mockResolvedValueOnce({
        ...MOCK_ENTRY,
        lockedAt: new Date(),
      } as never);
      await expect(service.lock('e1', 'st1')).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('deletes an unlocked entry', async () => {
      await service.delete('e1', 'st1');
      expect(mocks.prisma.client.journalEntry.delete).toHaveBeenCalledWith({ where: { id: 'e1' } });
    });

    it('rejects deleting a locked entry (immutability)', async () => {
      mocks.prisma.client.journalEntry.findUnique.mockResolvedValueOnce({
        ...MOCK_ENTRY,
        lockedAt: new Date(),
      } as never);
      await expect(service.delete('e1', 'st1')).rejects.toThrow('ENTRY_LOCKED');
    });

    it('rejects deleting a reversed entry', async () => {
      mocks.prisma.client.journalEntry.findUnique.mockResolvedValueOnce({
        ...MOCK_ENTRY,
        reversedBy: { id: 'e2' },
      } as never);
      await expect(service.delete('e1', 'st1')).rejects.toThrow('ENTRY_REVERSED');
    });
  });

  describe('reverse', () => {
    it('posts a storno entry with swapped debit and credit', async () => {
      await service.reverse('e1', 'st1', {});
      const args = (mocks.prisma.client.journalEntry.create as jest.Mock).mock.calls[0][0] as {
        data: { reversalOfId: string; description: string; lines: { create: { debit: number; credit: number }[] } };
      };
      expect(args.data.reversalOfId).toBe('e1');
      expect(args.data.description).toBe('Storno: Fattura pulizie marzo');
      expect(args.data.lines.create[0]).toMatchObject({ debit: 0, credit: 250 });
      expect(args.data.lines.create[1]).toMatchObject({ debit: 250, credit: 0 });
    });

    it('rejects reversing an already reversed entry', async () => {
      mocks.prisma.client.journalEntry.findUnique.mockResolvedValueOnce({
        ...MOCK_ENTRY,
        reversedBy: { id: 'e2' },
      } as never);
      await expect(service.reverse('e1', 'st1', {})).rejects.toThrow('ALREADY_REVERSED');
    });

    it('rejects reversing a reversal entry', async () => {
      mocks.prisma.client.journalEntry.findUnique.mockResolvedValueOnce({
        ...MOCK_ENTRY,
        reversalOfId: 'e0',
      } as never);
      await expect(service.reverse('e1', 'st1', {})).rejects.toThrow('CANNOT_REVERSE_REVERSAL');
    });
  });
});
