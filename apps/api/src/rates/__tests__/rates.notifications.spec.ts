import { notifyRateDueSoon } from '../rates.notifications';

const MOCK_RATE = {
  id: 'rate-1',
  amount: 200,
  paidAmount: 0,
  lateInterestAmount: 0,
  dueDate: new Date('2026-05-03'),
  unitId: 'unit-1',
  unit: { id: 'unit-1' },
  building: { name: 'Palazzo Centro', studioId: 'st1' },
};

const MOCK_ASSIGNMENT = {
  unitId: 'unit-1',
  titolo: 'proprietario',
  condomino: {
    user: { id: 'user-1', email: 'condo@example.it', firstName: 'Mario', lastName: 'Rossi' },
  },
};

interface CreateMocksOptions {
  rate?: Record<string, unknown> | null;
  assignments?: Record<string, unknown>[];
}

function createMocks({ rate = MOCK_RATE, assignments = [MOCK_ASSIGNMENT] }: CreateMocksOptions = {}) {
  return {
    prisma: {
      client: {
        rate: {
          findUnique: jest.fn(() => Promise.resolve(rate)),
        },
        unitCondomino: {
          findMany: jest.fn(() => Promise.resolve(assignments)),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job-1')),
    },
  };
}

describe('notifyRateDueSoon', () => {
  it('sends rate-due-soon email to condomino', async () => {
    const mocks = createMocks();
    const jobId = await notifyRateDueSoon({
      prisma: mocks.prisma as any,
      transactionalEmail: mocks.transactionalEmail as any,
      rateId: 'rate-1',
      daysToDue: 7,
    });
    expect(jobId).toBe('job-1');
    expect(mocks.transactionalEmail.send).toHaveBeenCalledWith(
      expect.objectContaining({ templateSlug: 'rate_due_soon', studioId: 'st1', to: 'condo@example.it' }),
    );
  });

  it('returns null when rate not found', async () => {
    const mocks = createMocks({ rate: null });
    const jobId = await notifyRateDueSoon({
      prisma: mocks.prisma as any,
      transactionalEmail: mocks.transactionalEmail as any,
      rateId: 'unknown',
      daysToDue: 7,
    });
    expect(jobId).toBeNull();
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('returns null when condomino has no email', async () => {
    const mocks = createMocks({
      assignments: [
        {
          ...MOCK_ASSIGNMENT,
          condomino: { user: { ...MOCK_ASSIGNMENT.condomino.user, email: null } },
        },
      ],
    });
    const jobId = await notifyRateDueSoon({
      prisma: mocks.prisma as any,
      transactionalEmail: mocks.transactionalEmail as any,
      rateId: 'rate-1',
      daysToDue: 7,
    });
    expect(jobId).toBeNull();
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('returns null when rate is fully paid', async () => {
    const mocks = createMocks({ rate: { ...MOCK_RATE, paidAmount: 200 } });
    const jobId = await notifyRateDueSoon({
      prisma: mocks.prisma as any,
      transactionalEmail: mocks.transactionalEmail as any,
      rateId: 'rate-1',
      daysToDue: 7,
    });
    expect(jobId).toBeNull();
    expect(mocks.transactionalEmail.send).not.toHaveBeenCalled();
  });
});
