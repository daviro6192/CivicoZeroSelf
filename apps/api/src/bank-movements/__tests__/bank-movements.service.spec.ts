import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { BankMovementsService, movementFingerprint } from '../bank-movements.service';

const CSV = Buffer.from(`Conto IT60X0542811101000000123456
Data valuta;Descrizione;Importo
15/06/2026;Bonifico rata Q2;525,00
16/06/2026;Pagamento fattura pulizie;-1.220,00`);

const CSV_UNKNOWN_IBAN = Buffer.from(`Conto DE89370400440532013000
Data valuta;Descrizione;Importo
15/06/2026;Giroconto;100,00`);

const MOCK_BUILDINGS = [
  { id: 'b1', name: 'Aurora', iban: 'IT60 X054 2811 1010 0000 0123 456' },
  { id: 'b2', name: 'Vip House', iban: null },
];

const MOCK_MOVEMENT = {
  id: 'm1',
  date: new Date('2026-06-15'),
  amount: 525,
  sign: 'entrata',
  description: 'Bonifico rata Q2',
  counterpart: null,
  iban: 'IT60X0542811101000000123456',
  reconciled: false,
  importBatch: 'batch1',
  fileName: 'estratto.csv',
  fingerprint: 'fp1',
  studioId: 'st1',
  buildingId: 'b1',
  building: { name: 'Aurora' },
  createdAt: new Date('2026-06-20T10:00:00Z'),
};

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findMany: jest.fn(() => Promise.resolve(MOCK_BUILDINGS)),
          findUnique: jest.fn(() => Promise.resolve({ id: 'b2', studioId: 'st1', isActive: true })),
        },
        bankMovement: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_MOVEMENT)),
          createMany: jest.fn(() => Promise.resolve({ count: 2 })),
          count: jest.fn(() => Promise.resolve(1)),
          update: jest.fn(() => Promise.resolve(MOCK_MOVEMENT)),
          delete: jest.fn(() => Promise.resolve(MOCK_MOVEMENT)),
        },
      },
    },
  };
}

describe('movementFingerprint', () => {
  it('is stable for the same movement and changes with the amount', () => {
    const movement = { date: '2026-06-15', amount: 525, sign: 'entrata' as const, description: 'Bonifico  rata' };
    const a = movementFingerprint('IT60X0542811101000000123456', movement);
    const b = movementFingerprint('IT60X0542811101000000123456', { ...movement, description: 'bonifico rata' });
    const c = movementFingerprint('IT60X0542811101000000123456', { ...movement, amount: 526 });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});

describe('BankMovementsService', () => {
  let service: BankMovementsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BankMovementsService(mocks.prisma as never);
  });

  describe('importStatements', () => {
    it('routes movements to the building matched by iban', async () => {
      const result = await service.importStatements('st1', [{ buffer: CSV, originalname: 'estratto.csv' }]);
      expect(result.summary).toMatchObject({ files: 1, rows: 2, entrate: 1, uscite: 1, unassigned: 0 });
      expect(result.results[0]).toMatchObject({ buildingId: 'b1', buildingName: 'Aurora' });
      const createArgs = (mocks.prisma.client.bankMovement.createMany as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>[];
      };
      expect(createArgs.data[0]).toMatchObject({ buildingId: 'b1', studioId: 'st1', sign: 'entrata' });
    });

    it('keeps movements unassigned when the iban is unknown', async () => {
      const result = await service.importStatements('st1', [{ buffer: CSV_UNKNOWN_IBAN, originalname: 'altro.csv' }]);
      expect(result.summary.unassigned).toBe(1);
      expect(result.results[0]?.buildingId).toBeUndefined();
      const createArgs = (mocks.prisma.client.bankMovement.createMany as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>[];
      };
      expect(createArgs.data[0]?.buildingId).toBeNull();
    });

    it('skips movements already imported (dedup on fingerprint)', async () => {
      const fingerprint = movementFingerprint('IT60X0542811101000000123456', {
        date: '2026-06-15',
        amount: 525,
        sign: 'entrata',
        description: 'Bonifico rata Q2',
      });
      (mocks.prisma.client.bankMovement.findMany as jest.Mock).mockResolvedValueOnce([{ fingerprint }]);
      const result = await service.importStatements('st1', [{ buffer: CSV, originalname: 'estratto.csv' }]);
      expect(result.summary.duplicates).toBe(1);
      expect(result.summary.rows).toBe(1);
    });

    it('reports unparsable files as per-file errors', async () => {
      const result = await service.importStatements('st1', [{ buffer: Buffer.from('x'), originalname: 'boh.pdf' }]);
      expect(result.results[0]?.error).toBe('UNSUPPORTED_STATEMENT_FORMAT');
    });

    it('surfaces a missing amount column as a talking per-file error', async () => {
      const file = Buffer.from('Data valuta;Descrizione;Note\n15/06/2026;Bonifico;ok');
      const result = await service.importStatements('st1', [{ buffer: file, originalname: 'senza-importo.csv' }]);
      expect(result.results[0]?.error).toBe('AMOUNT_COLUMN_NOT_FOUND');
      expect(result.summary.rows).toBe(0);
    });

    it('surfaces an unrecognized header as a talking per-file error', async () => {
      const file = Buffer.from('riga di saldo iniziale\nnessuna colonna riconoscibile');
      const result = await service.importStatements('st1', [{ buffer: file, originalname: 'ignoto.csv' }]);
      expect(result.results[0]?.error).toBe('CSV_HEADER_NOT_FOUND');
    });

    it('reports an empty file as a talking per-file error', async () => {
      const result = await service.importStatements('st1', [{ buffer: Buffer.from(''), originalname: 'vuoto.csv' }]);
      expect(result.results[0]?.error).toBe('EMPTY_STATEMENT_FILE');
    });

    it('rejects an empty batch', async () => {
      await expect(service.importStatements('st1', [])).rejects.toThrow(BadRequestException);
    });
  });

  describe('list', () => {
    it('filters unassigned movements', async () => {
      await service.list('st1', { unassigned: true } as never);
      const args = (mocks.prisma.client.bankMovement.findMany as jest.Mock).mock.calls[0]?.[0] as {
        where: Record<string, unknown>;
      };
      expect(args.where.buildingId).toBeNull();
    });

    it('filters by building and reconciled', async () => {
      await service.list('st1', { buildingId: 'b1', reconciled: false } as never);
      const args = (mocks.prisma.client.bankMovement.findMany as jest.Mock).mock.calls[0]?.[0] as {
        where: Record<string, unknown>;
      };
      expect(args.where).toMatchObject({ studioId: 'st1', buildingId: 'b1', reconciled: false });
    });
  });

  describe('assign', () => {
    it('routes a movement to a building of the studio', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        buildingId: null,
      });
      await service.assign('m1', 'st1', 'b2');
      expect(mocks.prisma.client.bankMovement.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { buildingId: 'b2' } }),
      );
    });

    it('rejects reconciled movements', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        reconciled: true,
      });
      await expect(service.assign('m1', 'st1', 'b2')).rejects.toThrow(ConflictException);
    });

    it('rejects movements of another studio', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        studioId: 'other',
      });
      await expect(service.assign('m1', 'st1', 'b2')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('edits fields and recomputes the dedup fingerprint', async () => {
      const dto = { date: '2026-07-01', description: 'Nuova descrizione', amount: 600 };
      await service.update('m1', 'st1', dto);
      const expected = movementFingerprint('IT60X0542811101000000123456', {
        date: '2026-07-01',
        amount: 600,
        sign: 'entrata',
        description: 'Nuova descrizione',
      });
      expect(mocks.prisma.client.bankMovement.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'm1' },
          data: expect.objectContaining({
            amount: 600,
            description: 'Nuova descrizione',
            date: new Date('2026-07-01'),
            fingerprint: expected,
          }),
        }),
      );
    });

    it('keeps existing values for omitted fields', async () => {
      await service.update('m1', 'st1', { description: 'Solo descrizione' });
      const args = (mocks.prisma.client.bankMovement.update as jest.Mock).mock.calls[0]?.[0] as {
        data: { amount: number; description: string };
      };
      expect(args.data.amount).toBe(525);
      expect(args.data.description).toBe('Solo descrizione');
    });

    it('rejects reconciled movements', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        reconciled: true,
      });
      await expect(service.update('m1', 'st1', { amount: 10 })).rejects.toThrow(ConflictException);
    });

    it('rejects movements of another studio', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        studioId: 'other',
      });
      await expect(service.update('m1', 'st1', { amount: 10 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes a non-reconciled movement', async () => {
      await service.delete('m1', 'st1');
      expect(mocks.prisma.client.bankMovement.delete).toHaveBeenCalledWith({ where: { id: 'm1' } });
    });

    it('rejects reconciled movements', async () => {
      (mocks.prisma.client.bankMovement.findUnique as jest.Mock).mockResolvedValueOnce({
        ...MOCK_MOVEMENT,
        reconciled: true,
      });
      await expect(service.delete('m1', 'st1')).rejects.toThrow(ConflictException);
    });
  });
});
