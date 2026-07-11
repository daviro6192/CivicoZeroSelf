import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AssembliesParticipantsService } from '../assemblies.participants.service';
import { AuthenticatedUser } from '../../auth/types';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';

const ADMIN: AuthenticatedUser = { id: 'u1', role: 'admin', studioId: STUDIO_ID } as AuthenticatedUser;
const CONDOMINO: AuthenticatedUser = { id: 'uc', role: 'condomino' } as AuthenticatedUser;

function makeAssembly(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a1',
    title: 'Assemblea',
    type: 'ordinaria',
    status: 'in_corso',
    date: new Date('2099-01-15'),
    time: '18:00',
    location: 'Sala',
    firstCall: null,
    secondCall: null,
    convocation: 'first',
    convocationDate: new Date(),
    totalMillesimi: 1000,
    presentMillesimi: 700,
    quorumRequired: 500,
    quorumReached: true,
    presidentId: null,
    secretaryId: null,
    annualReportId: null,
    buildingId: BUILDING_ID,
    createdAt: new Date('2026-01-01'),
    building: { name: 'Aurora', studioId: STUDIO_ID },
    agendaItems: [],
    participants: [
      { id: 'p1', condominoId: 'c1', millesimi: 500, present: true, delegateToId: null, rsvpStatus: 'confirmed' },
    ],
    resolutions: [],
    ...overrides,
  };
}

function createMocks(assembly: Record<string, unknown> = makeAssembly()) {
  return {
    prisma: {
      client: {
        assembly: {
          findUnique: jest.fn(() => Promise.resolve(assembly)),
          update: jest.fn(() => Promise.resolve(assembly)),
        },
        assemblyParticipant: {
          update: jest.fn(() => Promise.resolve({})),
          findFirst: jest.fn(() => Promise.resolve({ id: 'p2' })),
          findMany: jest.fn(() => Promise.resolve([])),
        },
        assemblyResolution: {
          create: jest.fn(() => Promise.resolve({})),
          findUnique: jest.fn(() =>
            Promise.resolve({
              id: 'res1',
              assemblyId: 'a1',
              title: 'Delibera',
              description: null,
              majorityType: 'ordinaria',
              approved: false,
              votesFor: 100,
              votesAgainst: 0,
            }),
          ),
          update: jest.fn((args: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: 'res1', assemblyId: 'a1', title: 'Delibera', description: null, ...args.data }),
          ),
          delete: jest.fn(() => Promise.resolve({})),
        },
        condomino: {
          findUnique: jest.fn((args: { where: { userId?: string; id?: string } }) => {
            if (args.where.id) {
              return Promise.resolve({
                id: args.where.id,
                user: { id: 'u-target', email: 'target@test.it' },
              });
            }
            return Promise.resolve({ id: 'c1', buildingId: BUILDING_ID, isActive: true });
          }),
          findFirst: jest.fn(() => Promise.resolve({ id: 'c1', isActive: true })),
          findMany: jest.fn(() => Promise.resolve([{ id: 'c1', buildingId: BUILDING_ID, isActive: true }])),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve({ studioId: STUDIO_ID })),
        },
        $transaction: jest.fn((ops: unknown[]) => Promise.resolve(ops.map(() => ({})))),
      },
    },
  };
}

const transactionalEmailMock = { send: jest.fn(() => Promise.resolve('job-1')) };

function makeService(mocks: ReturnType<typeof createMocks>): AssembliesParticipantsService {
  transactionalEmailMock.send.mockClear();
  return new AssembliesParticipantsService(
    mocks.prisma as unknown as ConstructorParameters<typeof AssembliesParticipantsService>[0],
    transactionalEmailMock as unknown as ConstructorParameters<typeof AssembliesParticipantsService>[1],
  );
}

describe('AssembliesParticipantsService', () => {
  describe('updateParticipant', () => {
    it('blocks updates when assembly is bozza', async () => {
      const mocks = createMocks(makeAssembly({ status: 'bozza' }));
      const service = makeService(mocks);
      await expect(service.updateParticipant('a1', 'p1', ADMIN, { present: true } as never)).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws when participant not found', async () => {
      const mocks = createMocks(makeAssembly({ participants: [] }));
      const service = makeService(mocks);
      await expect(service.updateParticipant('a1', 'missing', ADMIN, { present: true } as never)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('updates presence', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.updateParticipant('a1', 'p1', ADMIN, { present: false } as never);
      expect(mocks.prisma.client.assemblyParticipant.update).toHaveBeenCalled();
    });

    function twoParticipantsAssembly(): Record<string, unknown> {
      return makeAssembly({
        participants: [
          { id: 'p1', condominoId: 'c1', millesimi: 500, present: true, delegateToId: null, rsvpStatus: 'confirmed' },
          {
            id: 'p2',
            condominoId: 'c2',
            millesimi: 300,
            present: false,
            delegateToId: 'c1',
            rsvpStatus: 'no_response',
          },
        ],
      });
    }

    it('stores delegation to another participant condomino', async () => {
      const mocks = createMocks(twoParticipantsAssembly());
      const service = makeService(mocks);
      await service.updateParticipant('a1', 'p1', ADMIN, { delegateTo: 'c2' } as never);
      const updateMock = mocks.prisma.client.assemblyParticipant.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { delegateToId: string | null } };
      expect(call.data.delegateToId).toBe('c2');
    });

    it('clears delegation when delegateTo is null', async () => {
      const mocks = createMocks(twoParticipantsAssembly());
      const service = makeService(mocks);
      await service.updateParticipant('a1', 'p2', ADMIN, { delegateTo: null } as never);
      const updateMock = mocks.prisma.client.assemblyParticipant.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { delegateToId: string | null } };
      expect(call.data.delegateToId).toBeNull();
    });

    it('keeps existing delegation when delegateTo is undefined', async () => {
      const mocks = createMocks(twoParticipantsAssembly());
      const service = makeService(mocks);
      await service.updateParticipant('a1', 'p2', ADMIN, { present: true } as never);
      const updateMock = mocks.prisma.client.assemblyParticipant.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { delegateToId: string | null } };
      expect(call.data.delegateToId).toBe('c1');
    });

    it('rejects delegation to self', async () => {
      const mocks = createMocks(twoParticipantsAssembly());
      const service = makeService(mocks);
      await expect(service.updateParticipant('a1', 'p1', ADMIN, { delegateTo: 'c1' } as never)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects delegation to a non participant', async () => {
      const mocks = createMocks(twoParticipantsAssembly());
      const service = makeService(mocks);
      await expect(service.updateParticipant('a1', 'p1', ADMIN, { delegateTo: 'c-foreign' } as never)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('bulkUpdatePresence', () => {
    function multiParticipantAssembly(): Record<string, unknown> {
      return makeAssembly({
        participants: [
          {
            id: 'p1',
            condominoId: 'c1',
            millesimi: 500,
            present: false,
            delegateToId: null,
            rsvpStatus: 'no_response',
          },
          {
            id: 'p2',
            condominoId: 'c2',
            millesimi: 300,
            present: false,
            delegateToId: null,
            rsvpStatus: 'no_response',
          },
          { id: 'p3', condominoId: 'c3', millesimi: 200, present: true, delegateToId: null, rsvpStatus: 'no_response' },
        ],
      });
    }

    it('updates several participants in a single transaction', async () => {
      const mocks = createMocks(multiParticipantAssembly());
      const service = makeService(mocks);
      await service.bulkUpdatePresence('a1', ADMIN, {
        updates: [
          { participantId: 'p1', present: true },
          { participantId: 'p2', present: true },
          { participantId: 'p3', present: false },
        ],
      });
      const tx = mocks.prisma.client.$transaction as unknown as jest.Mock;
      expect(tx).toHaveBeenCalledTimes(1);
      const ops = tx.mock.calls[0][0] as unknown[];
      expect(ops).toHaveLength(3);
    });

    it('rejects when assembly is not editable', async () => {
      const mocks = createMocks(makeAssembly({ status: 'conclusa' }));
      const service = makeService(mocks);
      await expect(
        service.bulkUpdatePresence('a1', ADMIN, { updates: [{ participantId: 'p1', present: true }] }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects participantIds not belonging to the assembly', async () => {
      const mocks = createMocks(multiParticipantAssembly());
      const service = makeService(mocks);
      await expect(
        service.bulkUpdatePresence('a1', ADMIN, { updates: [{ participantId: 'foreign', present: true }] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects duplicate participantIds in the same payload', async () => {
      const mocks = createMocks(multiParticipantAssembly());
      const service = makeService(mocks);
      await expect(
        service.bulkUpdatePresence('a1', ADMIN, {
          updates: [
            { participantId: 'p1', present: true },
            { participantId: 'p1', present: false },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('skips transaction when payload is empty', async () => {
      const mocks = createMocks(multiParticipantAssembly());
      const service = makeService(mocks);
      await service.bulkUpdatePresence('a1', ADMIN, { updates: [] });
      const tx = mocks.prisma.client.$transaction as unknown as jest.Mock;
      expect(tx).not.toHaveBeenCalled();
    });
  });

  describe('createResolution', () => {
    it('rejects when not in_corso', async () => {
      const mocks = createMocks(makeAssembly({ status: 'bozza' }));
      const service = makeService(mocks);
      await expect(
        service.createResolution('a1', ADMIN, {
          title: 'Test',
          majorityType: 'ordinaria',
          votesFor: 600,
          votesAgainst: 0,
        } as never),
      ).rejects.toThrow(ConflictException);
    });

    it('persists approved when majority and millesimi met', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.createResolution('a1', ADMIN, {
        title: 'Approvazione bilancio',
        majorityType: 'ordinaria',
        votesFor: 700,
        votesAgainst: 100,
      } as never);
      const createMock = mocks.prisma.client.assemblyResolution.create as unknown as jest.Mock;
      const call = createMock.mock.calls[0][0] as { data: { approved: boolean } };
      expect(call.data.approved).toBe(true);
    });
  });

  describe('updateResolution', () => {
    it('recomputes approval on update', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const result = await service.updateResolution('a1', 'res1', ADMIN, {
        votesFor: 700,
        votesAgainst: 100,
      } as never);
      expect(result.approved).toBe(true);
    });

    it('rejects update when not in_corso', async () => {
      const mocks = createMocks(makeAssembly({ status: 'conclusa' }));
      const service = makeService(mocks);
      await expect(service.updateResolution('a1', 'res1', ADMIN, { title: 'x' } as never)).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws when resolution not found', async () => {
      const mocks = createMocks();
      mocks.prisma.client.assemblyResolution.findUnique = jest.fn(() => Promise.resolve(null as never));
      const service = makeService(mocks);
      await expect(service.updateResolution('a1', 'missing', ADMIN, { title: 'x' } as never)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteResolution', () => {
    it('deletes a resolution while in_corso', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.deleteResolution('a1', 'res1', ADMIN);
      expect(mocks.prisma.client.assemblyResolution.delete).toHaveBeenCalled();
    });

    it('rejects delete when not in_corso', async () => {
      const mocks = createMocks(makeAssembly({ status: 'conclusa' }));
      const service = makeService(mocks);
      await expect(service.deleteResolution('a1', 'res1', ADMIN)).rejects.toThrow(ConflictException);
    });
  });

  describe('rsvp', () => {
    it('requires condomino role', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      const service = makeService(mocks);
      await expect(service.rsvp('a1', ADMIN, { status: 'confirmed' } as never)).rejects.toThrow(ForbiddenException);
    });

    it('throws conflict when assembly is not convocata', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await expect(service.rsvp('a1', CONDOMINO, { status: 'confirmed' } as never)).rejects.toThrow(ConflictException);
    });

    it('rejects unknown delegate', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      mocks.prisma.client.assemblyParticipant.findFirst = jest.fn(() => Promise.resolve(null as never));
      const service = makeService(mocks);
      await expect(
        service.rsvp('a1', CONDOMINO, { status: 'confirmed', delegateTo: 'unknown' } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates rsvp for valid condomino', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      const service = makeService(mocks);
      await service.rsvp('a1', CONDOMINO, { status: 'confirmed' } as never);
      expect(mocks.prisma.client.assemblyParticipant.update).toHaveBeenCalled();
    });

    it('selects the condomino membership for the building of the assembly', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      const service = makeService(mocks);
      await service.rsvp('a1', CONDOMINO, { status: 'confirmed' } as never);
      expect(mocks.prisma.client.condomino.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'uc', buildingId: BUILDING_ID } }),
      );
    });

    it('rejects when the user is not a condomino in the building of the assembly', async () => {
      const mocks = createMocks(makeAssembly({ status: 'convocata' }));
      mocks.prisma.client.condomino.findFirst = jest.fn(() => Promise.resolve(null as never));
      const service = makeService(mocks);
      await expect(service.rsvp('a1', CONDOMINO, { status: 'confirmed' } as never)).rejects.toThrow(NotFoundException);
    });
  });
});
