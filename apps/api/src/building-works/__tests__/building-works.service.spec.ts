import { NotFoundException, BadRequestException } from '@nestjs/common';
import { BuildingWorksService } from '../building-works.service';

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true, name: 'QA Olimpo', cf: '97110020155' };

const MOCK_WORK = {
  id: 'w1',
  buildingId: 'b1',
  description: 'Rifacimento facciata',
  aliquota: 50,
  fiscalYear: 2026,
  amountPaid: 10000,
  createdAt: new Date('2026-07-01T10:00:00Z'),
  payments: [{ amount: 500 }, { amount: 250 }],
  building: { studioId: 'st1' },
};

const MOCK_UNITS = [
  {
    id: 'u1',
    number: 'A1',
    millesimi: 500,
    unitCondomini: [
      {
        condomino: {
          codiceFiscale: 'RSSMRA',
          user: { firstName: 'Mario', lastName: 'Rossi' },
          delinquencies: [],
        },
      },
    ],
    workPayments: [{ amount: 5000 }],
  },
  {
    id: 'u2',
    number: 'A2',
    millesimi: 500,
    unitCondomini: [
      {
        condomino: {
          codiceFiscale: null,
          user: { firstName: 'Anna', lastName: 'Verdi' },
          delinquencies: [{ status: 'critical' }],
        },
      },
    ],
    workPayments: [],
  },
];

function createMocks() {
  return {
    prisma: {
      client: {
        building: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
          findUniqueOrThrow: jest.fn(() => Promise.resolve(MOCK_BUILDING)),
        },
        buildingWork: {
          findMany: jest.fn(() => Promise.resolve([MOCK_WORK])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_WORK)),
          create: jest.fn(() => Promise.resolve(MOCK_WORK)),
          update: jest.fn(() => Promise.resolve(MOCK_WORK)),
          delete: jest.fn(() => Promise.resolve({})),
        },
        buildingWorkPayment: {
          create: jest.fn(() => Promise.resolve({})),
          findUnique: jest.fn(() => Promise.resolve({ id: 'p1', workId: 'w1' })),
          delete: jest.fn(() => Promise.resolve({})),
        },
        unit: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'u1', buildingId: 'b1' })),
          findMany: jest.fn(() => Promise.resolve(MOCK_UNITS)),
        },
      },
    },
  };
}

describe('BuildingWorksService', () => {
  let service: BuildingWorksService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new BuildingWorksService(mocks.prisma as never);
  });

  it('lists works with the payments total', async () => {
    const works = await service.list('st1', { buildingId: 'b1' });
    expect(works[0]).toEqual(expect.objectContaining({ amountPaid: 10000, paymentsTotal: 750 }));
  });

  it('rejects aliquote other than 36 and 50', async () => {
    await expect(
      service.create('st1', { buildingId: 'b1', description: 'X', aliquota: 40, fiscalYear: 2026, amountPaid: 1 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('registers a payment only for units of the same building', async () => {
    (mocks.prisma.client.unit.findUnique as jest.Mock).mockResolvedValueOnce({ id: 'u9', buildingId: 'other' });
    await expect(
      service.addPayment('w1', 'st1', { unitId: 'u9', amount: 100, paidDate: '2026-11-30' }),
    ).rejects.toThrow('UNIT_NOT_FOUND');
  });

  it('builds the deduction report capping and zeroing delinquents', async () => {
    const report = await service.getDeductions('w1', 'st1');
    expect(report.rows[0]).toEqual(
      expect.objectContaining({ unitNumber: 'A1', quotaTeorica: 5000, versato: 5000, detrazione: 2500 }),
    );
    expect(report.rows[1]).toEqual(expect.objectContaining({ unitNumber: 'A2', moroso: true, detrazione: 0 }));
    expect(report.totalDetrazioni).toBe(2500);
  });

  it('filters payments within the end of the fiscal year', async () => {
    await service.getDeductions('w1', 'st1');
    const args = (mocks.prisma.client.unit.findMany as jest.Mock).mock.calls[0][0] as {
      include: { workPayments: { where: { paidDate: { lt: Date } } } };
    };
    expect(args.include.workPayments.where.paidDate.lt).toEqual(new Date(Date.UTC(2027, 0, 1)));
  });

  it('exports the txt with the building header', async () => {
    const result = await service.getExport('w1', 'st1');
    expect(result.fileName).toBe('detrazioni-2026.txt');
    expect(result.content).toContain('DETRAZIONI;2026;97110020155;QA OLIMPO;RIFACIMENTO FACCIATA;50%');
  });

  it('rejects works of another studio', async () => {
    (mocks.prisma.client.buildingWork.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_WORK,
      building: { studioId: 'other' },
    });
    await expect(service.getDeductions('w1', 'st1')).rejects.toThrow(NotFoundException);
  });
});
