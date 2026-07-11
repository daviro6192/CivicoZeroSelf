jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AssembliesService } from '../assemblies.service';
import { AuthenticatedUser } from '../../auth/types';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';

const ADMIN: AuthenticatedUser = { id: 'u1', role: 'admin', studioId: STUDIO_ID } as AuthenticatedUser;

function makeAssembly(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a1',
    title: 'Assemblea 2026',
    type: 'ordinaria',
    status: 'bozza',
    date: new Date('2099-01-15'),
    time: '18:00',
    location: 'Sala',
    firstCall: null,
    secondCall: null,
    convocation: null,
    convocationDate: null,
    totalMillesimi: 1000,
    presentMillesimi: 0,
    quorumRequired: 0,
    quorumReached: false,
    presidentId: null,
    secretaryId: null,
    annualReportId: null,
    buildingId: BUILDING_ID,
    createdAt: new Date('2026-01-01'),
    building: { name: 'Aurora', studioId: STUDIO_ID },
    agendaItems: [],
    participants: [],
    resolutions: [],
    ...overrides,
  };
}

function createMocks(assembly: Record<string, unknown> = makeAssembly()) {
  return {
    prisma: {
      client: {
        assembly: {
          findMany: jest.fn(() => Promise.resolve([assembly])),
          count: jest.fn(() => Promise.resolve(1)),
          findUnique: jest.fn(() => Promise.resolve(assembly)),
          create: jest.fn(() => Promise.resolve(assembly)),
          update: jest.fn((args: { data: Record<string, unknown> }) => Promise.resolve({ ...assembly, ...args.data })),
        },
        assemblyParticipant: {
          updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: 'c1' }, { id: 'c2' }])),
          findUnique: jest.fn(() => Promise.resolve({ id: 'c1', buildingId: BUILDING_ID, isActive: true })),
        },
        unit: {
          findMany: jest.fn(() =>
            Promise.resolve([
              { millesimi: 500, unitCondomini: [{ condominoId: 'c1', titolo: 'proprietario', isMain: true }] },
              { millesimi: 500, unitCondomini: [{ condominoId: 'c2', titolo: 'proprietario', isMain: true }] },
            ]),
          ),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve({ id: BUILDING_ID, studioId: STUDIO_ID, isActive: true })),
        },
        annualReport: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'ar1', status: 'draft' })),
          update: jest.fn(() => Promise.resolve({})),
        },
        balanceSheet: {
          updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
        },
      },
    },
    emailQueue: {
      enqueue: jest.fn(() => Promise.resolve('job1')),
    },
  };
}

function makeService(
  mocks: ReturnType<typeof createMocks>,
  documentsService: { sendConvocation: jest.Mock } = { sendConvocation: jest.fn(() => Promise.resolve()) },
  transactionalEmail: { send: jest.Mock } = { send: jest.fn(() => Promise.resolve('j1')) },
): AssembliesService {
  const planFeatures = { assertLimit: jest.fn(() => Promise.resolve()) };
  return new AssembliesService(
    mocks.prisma as unknown as ConstructorParameters<typeof AssembliesService>[0],
    planFeatures as unknown as ConstructorParameters<typeof AssembliesService>[1],
    documentsService as unknown as ConstructorParameters<typeof AssembliesService>[2],
    transactionalEmail as unknown as ConstructorParameters<typeof AssembliesService>[3],
  );
}

describe('AssembliesService', () => {
  describe('getConstraints', () => {
    it('returns minDate at midnight, today plus 5 days', () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const before = Date.now();
      const result = service.getConstraints();
      const after = Date.now();

      expect(result.minNoticeDays).toBe(5);
      expect(typeof result.timezone).toBe('string');
      expect(result.timezone.length).toBeGreaterThan(0);

      const minDate = new Date(`${result.minDate}T00:00:00`);
      const expectedMinFromBefore = new Date(before + 5 * 24 * 60 * 60 * 1000);
      expectedMinFromBefore.setHours(0, 0, 0, 0);
      const expectedMinFromAfter = new Date(after + 5 * 24 * 60 * 60 * 1000);
      expectedMinFromAfter.setHours(0, 0, 0, 0);

      expect(minDate.getTime()).toBeGreaterThanOrEqual(expectedMinFromBefore.getTime());
      expect(minDate.getTime()).toBeLessThanOrEqual(expectedMinFromAfter.getTime());
    });
  });

  describe('list', () => {
    it('returns paginated assemblies', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const result = await service.list(ADMIN, { page: 1, limit: 10 } as never);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('throws forbidden when non-superuser has no studio', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await expect(
        service.list({ id: 'u1', role: 'admin' } as AuthenticatedUser, { page: 1, limit: 10 } as never),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('get', () => {
    it('returns assembly detail', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const result = await service.get('a1', ADMIN);
      expect(result.id).toBe('a1');
    });

    it('throws not found when missing', async () => {
      const mocks = createMocks();
      mocks.prisma.client.assembly.findUnique = jest.fn(() => Promise.resolve(null as unknown as never));
      const service = makeService(mocks);
      await expect(service.get('missing', ADMIN)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('auto-creates participants from active condomini with total millesimi', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.create(ADMIN, {
        title: 'Nuova',
        buildingId: BUILDING_ID,
        type: 'ordinaria',
        date: '2099-06-01',
        time: '18:00',
        location: 'Sala',
      } as never);
      const createMock = mocks.prisma.client.assembly.create as unknown as jest.Mock;
      const call = createMock.mock.calls[0][0] as { data: { totalMillesimi: number } };
      expect(call.data.totalMillesimi).toBe(1000);
    });

    it('gives a co-owned unit millesimi only to the main owner', async () => {
      const mocks = createMocks();
      (mocks.prisma.client.condomino.findMany as unknown as jest.Mock).mockResolvedValueOnce([
        { id: 'ugo' },
        { id: 'pia' },
      ]);
      (mocks.prisma.client.unit.findMany as unknown as jest.Mock).mockResolvedValueOnce([
        {
          millesimi: 100,
          unitCondomini: [
            { condominoId: 'ugo', titolo: 'comproprietario', isMain: true },
            { condominoId: 'pia', titolo: 'comproprietario', isMain: false },
          ],
        },
      ]);
      const service = makeService(mocks);
      await service.create(ADMIN, {
        title: 'Comproprieta',
        buildingId: BUILDING_ID,
        type: 'ordinaria',
        date: '2099-06-01',
        time: '18:00',
        location: 'Sala',
      } as never);
      const createMock = mocks.prisma.client.assembly.create as unknown as jest.Mock;
      const data = createMock.mock.calls[0][0].data as {
        totalMillesimi: number;
        participants: { create: { condominoId: string; millesimi: number }[] };
      };
      expect(data.totalMillesimi).toBe(100);
      const byId = Object.fromEntries(data.participants.create.map((p) => [p.condominoId, p.millesimi]));
      expect(byId.ugo).toBe(100);
      expect(byId.pia).toBe(0);
    });

    it('throws forbidden when user has no studio', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await expect(
        service.create(
          { id: 'u1', role: 'condomino' } as AuthenticatedUser,
          {
            title: 'x',
            buildingId: BUILDING_ID,
            type: 'ordinaria',
            date: '2099-06-01',
            time: '18:00',
            location: 'Sala',
          } as never,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('blocks update when assembly is not draft', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      const service = makeService(mocks);
      await expect(service.update('a1', ADMIN, { title: 'new' } as never)).rejects.toThrow(ConflictException);
    });

    it('clears firstCall when null is sent', async () => {
      const mocks = createMocks(makeAssembly({ firstCall: new Date('2099-01-01') }));
      const service = makeService(mocks);
      await service.update('a1', ADMIN, { firstCall: null } as never);
      const updateMock = mocks.prisma.client.assembly.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { firstCall: Date | null } };
      expect(call.data.firstCall).toBeNull();
    });

    it('does not touch firstCall when omitted', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.update('a1', ADMIN, { title: 'nuovo titolo valido' } as never);
      const updateMock = mocks.prisma.client.assembly.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: Record<string, unknown> };
      expect('firstCall' in call.data).toBe(false);
    });
  });

  describe('convoke', () => {
    it('rejects convocation with less than 5 days notice', async () => {
      const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      const mocks = createMocks(makeAssembly({ date: soon }));
      const service = makeService(mocks);
      await expect(service.convoke('a1', ADMIN)).rejects.toThrow(BadRequestException);
    });

    it('transitions to convocata and triggers atomic convocation email send', async () => {
      const far = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const assembly = makeAssembly({ date: far, participants: [{ condominoId: 'c1' }] });
      const mocks = createMocks(assembly);
      mocks.prisma.client.assembly.update = jest.fn(() =>
        Promise.resolve({ ...assembly, status: 'convocata', participants: [{ condominoId: 'c1' }] } as never),
      ) as never;
      const documentsService = { sendConvocation: jest.fn(() => Promise.resolve()) };
      const service = makeService(mocks, documentsService);
      const result = await service.convoke('a1', ADMIN);
      expect(result.status).toBe('convocata');
      expect(documentsService.sendConvocation).toHaveBeenCalledWith('a1', ADMIN, {});
    });

    it('still transitions when email send fails so caller is not blocked', async () => {
      const far = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const assembly = makeAssembly({ date: far, participants: [{ condominoId: 'c1' }] });
      const mocks = createMocks(assembly);
      mocks.prisma.client.assembly.update = jest.fn(() =>
        Promise.resolve({ ...assembly, status: 'convocata', participants: [{ condominoId: 'c1' }] } as never),
      ) as never;
      const documentsService = { sendConvocation: jest.fn(() => Promise.reject(new Error('redis down'))) };
      const service = makeService(mocks, documentsService);
      const result = await service.convoke('a1', ADMIN);
      expect(result.status).toBe('convocata');
      expect(documentsService.sendConvocation).toHaveBeenCalled();
    });

    it('blocks convocation when already convocata', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      const service = makeService(mocks);
      await expect(service.convoke('a1', ADMIN)).rejects.toThrow(ConflictException);
    });
  });

  describe('start', () => {
    it('starts in_corso with quorumReached false when quorum is not reached', async () => {
      const assembly = makeAssembly({
        status: 'convocata',
        totalMillesimi: 1000,
        participants: [
          { id: 'p1', millesimi: 100, present: false, delegateToId: null },
          { id: 'p2', millesimi: 100, present: false, delegateToId: null },
        ],
      });
      const mocks = createMocks(assembly);
      const updateMock = jest.fn(() => Promise.resolve({ ...assembly, status: 'in_corso' } as never));
      mocks.prisma.client.assembly.update = updateMock as never;
      const service = makeService(mocks);
      await service.start('a1', ADMIN, { convocation: 'first' } as never);
      expect(updateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'in_corso', quorumReached: false }),
        }),
      );
    });

    it('pre-fills present from rsvp confirmed participants before checking quorum', async () => {
      const assembly = makeAssembly({ status: 'convocata', totalMillesimi: 1000 });
      const mocks = createMocks(assembly);
      const service = makeService(mocks);
      try {
        await service.start('a1', ADMIN, {} as never);
      } catch {}
      expect(mocks.prisma.client.assemblyParticipant.updateMany).toHaveBeenCalledWith({
        where: { assemblyId: 'a1', rsvpStatus: 'confirmed', present: false },
        data: { present: true },
      });
    });

    it('records heldDate from dto when starting in_corso', async () => {
      const assembly = makeAssembly({
        status: 'convocata',
        totalMillesimi: 1000,
        participants: [
          { id: 'p1', millesimi: 700, present: true, delegateToId: null },
          { id: 'p2', millesimi: 100, present: true, delegateToId: null },
        ],
      });
      const mocks = createMocks(assembly);
      const updateMock = jest.fn(() => Promise.resolve({ ...assembly, status: 'in_corso' } as never));
      mocks.prisma.client.assembly.update = updateMock as never;
      const service = makeService(mocks);
      await service.start('a1', ADMIN, { convocation: 'first', heldDate: '2026-07-01' } as never);
      expect(updateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'in_corso', quorumReached: true, heldDate: new Date('2026-07-01') }),
        }),
      );
    });

    it('starts in_corso even when quorum fails on a past second call (no auto-deserta)', async () => {
      const past = new Date(Date.now() - 60 * 60 * 1000);
      const assembly = makeAssembly({
        status: 'convocata',
        secondCall: past,
        totalMillesimi: 1000,
        participants: [{ id: 'p1', millesimi: 50, present: true, delegateToId: null }],
      });
      const mocks = createMocks(assembly);
      const updateMock = jest.fn(() => Promise.resolve({ ...assembly, status: 'in_corso' } as never));
      mocks.prisma.client.assembly.update = updateMock as never;
      const service = makeService(mocks);
      await service.start('a1', ADMIN, { convocation: 'second' } as never);
      expect(updateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'in_corso', quorumReached: false }),
        }),
      );
    });
  });

  describe('cancel', () => {
    it('blocks cancel when already in_corso', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await expect(service.cancel('a1', ADMIN)).rejects.toThrow(ConflictException);
    });

    it('cancels a draft without notifying participants', async () => {
      const assembly = makeAssembly({ status: 'bozza', participants: [{ condominoId: 'c1' }] });
      const mocks = createMocks(assembly);
      mocks.prisma.client.assembly.update = jest.fn(() =>
        Promise.resolve({ ...assembly, status: 'annullata' } as never),
      ) as never;
      const transactionalEmail = { send: jest.fn(() => Promise.resolve('j1')) };
      const service = makeService(mocks, undefined, transactionalEmail);
      const result = await service.cancel('a1', ADMIN);
      expect(result.status).toBe('annullata');
      expect(transactionalEmail.send).not.toHaveBeenCalled();
    });
  });

  describe('complete', () => {
    it('throws when assembly is not in_corso', async () => {
      const mocks = createMocks(makeAssembly({ status: 'bozza' }));
      const service = makeService(mocks);
      await expect(service.complete('a1', ADMIN)).rejects.toThrow(ConflictException);
    });

    it('marks linked annual report as approved when an approved resolution exists', async () => {
      const mocks = createMocks(
        makeAssembly({
          status: 'in_corso',
          annualReportId: 'ar1',
          resolutions: [{ approved: true }],
        }),
      );
      const service = makeService(mocks);
      await service.complete('a1', ADMIN);
      expect(mocks.prisma.client.annualReport.update).toHaveBeenCalled();
    });
  });

  describe('setPresidency', () => {
    it('blocks setting presidency on concluded assembly', async () => {
      const mocks = createMocks(makeAssembly({ status: 'conclusa' }));
      const service = makeService(mocks);
      await expect(service.setPresidency('a1', ADMIN, { presidentId: 'p1' } as never)).rejects.toThrow(
        ConflictException,
      );
    });

    it('sets only the provided role and leaves the other untouched', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await service.setPresidency('a1', ADMIN, { presidentId: 'c1' } as never);
      const updateMock = mocks.prisma.client.assembly.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: Record<string, unknown> };
      expect(call.data.presidentId).toBe('c1');
      expect('secretaryId' in call.data).toBe(false);
    });

    it('clears the president when null is sent', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso', presidentId: 'c1' }));
      const service = makeService(mocks);
      await service.setPresidency('a1', ADMIN, { presidentId: null } as never);
      const updateMock = mocks.prisma.client.assembly.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { presidentId: string | null } };
      expect(call.data.presidentId).toBeNull();
    });
  });

  describe('getAttendanceReport', () => {
    it('computes attendance stats from participants', async () => {
      const mocks = createMocks(
        makeAssembly({
          participants: [
            {
              condominoId: 'c1',
              rsvpStatus: 'confirmed',
              present: true,
              condomino: { user: { firstName: 'A', lastName: 'B' } },
            },
            {
              condominoId: 'c2',
              rsvpStatus: 'confirmed',
              present: false,
              condomino: { user: { firstName: 'C', lastName: 'D' } },
            },
            {
              condominoId: 'c3',
              rsvpStatus: 'no_response',
              present: true,
              condomino: { user: { firstName: 'E', lastName: 'F' } },
            },
          ],
        }),
      );
      const service = makeService(mocks);
      const report = await service.getAttendanceReport('a1', ADMIN);
      expect(report.totalConfirmed).toBe(2);
      expect(report.totalPresent).toBe(2);
      expect(report.surprises).toBe(1);
      expect(report.absentDespiteConfirm).toBe(1);
    });
  });
});
