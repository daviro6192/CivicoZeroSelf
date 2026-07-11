import { NotFoundException } from '@nestjs/common';
import { Modello770Service } from '../modello770.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true, name: 'QA Olimpo', cf: '97110020155' };

const MOCK_LINES = [
  {
    codiceTributo: '1040',
    referenceMonth: 6,
    referenceYear: 2026,
    amount: 200,
    f24: { dueDate: new Date(Date.UTC(2026, 7, 16)), paidAt: new Date(Date.UTC(2026, 7, 10)), state: 'paid' },
  },
  {
    codiceTributo: '1040',
    referenceMonth: 7,
    referenceYear: 2026,
    amount: 100,
    f24: { dueDate: new Date(Date.UTC(2026, 7, 16)), paidAt: null, state: 'to_download' },
  },
];

function createMocks() {
  return {
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        f24Line: { findMany: jest.fn(() => Promise.resolve(MOCK_LINES)) },
        withholdingDebt: { aggregate: jest.fn(() => Promise.resolve({ _sum: { amount: 300 } })) },
      },
    },
  };
}

describe('Modello770Service', () => {
  let service: Modello770Service;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new Modello770Service(mocks.prisma as never);
  });

  it('queries only the withholding tributes, excluding debit f24s like imu', async () => {
    await service.getProspetto('st1', { buildingId: 'b1', year: 2026 });
    const args = (mocks.prisma.client.f24Line.findMany as jest.Mock).mock.calls[0][0] as {
      where: { codiceTributo: { in: string[] } };
    };
    expect(args.where.codiceTributo.in.sort()).toEqual(['1019', '1020', '1040']);
  });

  it('builds the quadro ST with paid-only versate and the saldo', async () => {
    const result = await service.getProspetto('st1', { buildingId: 'b1', year: 2026 });
    expect(result.righeSt).toHaveLength(2);
    expect(result.righeSt[0]).toEqual(
      expect.objectContaining({ codiceTributo: '1040', amount: 200, state: 'paid', paidAt: '2026-08-10' }),
    );
    expect(result.totalOperate).toBe(300);
    expect(result.totalVersate).toBe(200);
    expect(result.saldo).toBe(100);
    expect(result.quadrato).toBe(false);
  });

  it('reports saldo zero when everything is paid', async () => {
    (mocks.prisma.client.f24Line.findMany as jest.Mock).mockResolvedValueOnce([
      MOCK_LINES[0],
      { ...MOCK_LINES[1], f24: { ...MOCK_LINES[1]?.f24, state: 'paid', paidAt: new Date() } },
    ]);
    const result = await service.getProspetto('st1', { buildingId: 'b1', year: 2026 });
    expect(result.totalVersate).toBe(300);
    expect(result.saldo).toBe(0);
    expect(result.quadrato).toBe(true);
  });

  it('exports the txt with header, st records and totals', async () => {
    const result = await service.getExport('st1', { buildingId: 'b1', year: 2026 });
    const rows = result.content.trim().split('\r\n');
    expect(result.fileName).toBe('modello770-2026.txt');
    expect(rows[0]).toBe('770;2026;97110020155;QA OLIMPO');
    expect(rows[1]).toBe('ST;1040;062026;200.00;2026-08-10;PAID');
    expect(rows[3]).toBe('TOTALI;300.00;200.00;100.00');
  });

  it('rejects buildings of another studio', async () => {
    mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'x' } as never);
    await expect(service.getProspetto('st1', { buildingId: 'b1', year: 2026 })).rejects.toThrow(NotFoundException);
  });
});
