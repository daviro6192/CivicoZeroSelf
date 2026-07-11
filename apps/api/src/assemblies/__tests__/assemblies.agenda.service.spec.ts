import { ConflictException, NotFoundException } from '@nestjs/common';
import { AssembliesAgendaService } from '../assemblies.agenda.service';
import { AuthenticatedUser } from '../../auth/types';

const ADMIN: AuthenticatedUser = { id: 'u1', role: 'admin', studioId: 'st1' } as AuthenticatedUser;

function makeAssembly(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a1',
    title: 'Test',
    type: 'ordinaria',
    status: 'bozza',
    date: new Date('2099-01-01'),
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
    buildingId: 'b1',
    createdAt: new Date(),
    building: { name: 'Aurora', studioId: 'st1' },
    agendaItems: [],
    participants: [],
    resolutions: [],
    ...overrides,
  };
}

function createMocks(assembly = makeAssembly()) {
  return {
    prisma: {
      client: {
        assembly: { findUnique: jest.fn(() => Promise.resolve(assembly)) },
        assemblyAgendaItem: {
          create: jest.fn(() =>
            Promise.resolve({
              id: 'ai1',
              assemblyId: 'a1',
              title: 'Punto',
              description: null,
              order: 1,
              documentId: null,
            }),
          ),
          findUnique: jest.fn(() => Promise.resolve({ id: 'ai1', assemblyId: 'a1' })),
          update: jest.fn(() =>
            Promise.resolve({
              id: 'ai1',
              assemblyId: 'a1',
              title: 'Punto mod',
              description: null,
              order: 1,
              documentId: null,
            }),
          ),
          delete: jest.fn(() => Promise.resolve({})),
          updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
        },
        condomino: { findUnique: jest.fn(() => Promise.resolve({ buildingId: 'b1', isActive: true })) },
      },
    },
  };
}

function makeService(mocks: ReturnType<typeof createMocks>): AssembliesAgendaService {
  const transactionalEmail = { send: jest.fn(() => Promise.resolve('job-1')) };
  return new AssembliesAgendaService(
    mocks.prisma as unknown as ConstructorParameters<typeof AssembliesAgendaService>[0],
    transactionalEmail as unknown as ConstructorParameters<typeof AssembliesAgendaService>[1],
  );
}

describe('AssembliesAgendaService', () => {
  describe('create', () => {
    it('creates agenda item for draft assembly', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const result = await service.create('a1', ADMIN, { title: 'Punto', order: 1 } as never);
      expect(result.id).toBe('ai1');
    });

    it('rejects when assembly is concluded', async () => {
      const mocks = createMocks(makeAssembly({ status: 'conclusa' }));
      const service = makeService(mocks);
      await expect(service.create('a1', ADMIN, { title: 'x', order: 1 } as never)).rejects.toThrow(ConflictException);
    });

    it('marks a point created during the live session as added during session', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await service.create('a1', ADMIN, { title: 'Punto emerso', order: 6 } as never);
      expect(mocks.prisma.client.assemblyAgendaItem.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ addedDuringSession: true }) }),
      );
    });
  });

  describe('update', () => {
    it('updates existing agenda item', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const result = await service.update('a1', 'ai1', ADMIN, { title: 'Updated' } as never);
      expect(result.title).toBe('Punto mod');
    });

    it('throws when item not found', async () => {
      const mocks = createMocks();
      mocks.prisma.client.assemblyAgendaItem.findUnique = jest.fn(() => Promise.resolve(null as never));
      const service = makeService(mocks);
      await expect(service.update('a1', 'missing', ADMIN, { title: 'x' } as never)).rejects.toThrow(NotFoundException);
    });

    it('allows saving discussion while assembly is in progress', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await service.update('a1', 'ai1', ADMIN, { discussion: 'note di discussione' } as never);
      const updateMock = mocks.prisma.client.assemblyAgendaItem.update as unknown as jest.Mock;
      const call = updateMock.mock.calls[0][0] as { data: { discussion: string } };
      expect(call.data.discussion).toBe('note di discussione');
    });

    it('rejects title change while assembly is in progress', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      const service = makeService(mocks);
      await expect(service.update('a1', 'ai1', ADMIN, { title: 'Nuovo' } as never)).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('deletes agenda item', async () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      await service.remove('a1', 'ai1', ADMIN);
      expect(mocks.prisma.client.assemblyAgendaItem.delete).toHaveBeenCalled();
      expect(mocks.prisma.client.assemblyAgendaItem.updateMany).toHaveBeenCalled();
    });

    it('removes a point added during the live session', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      mocks.prisma.client.assemblyAgendaItem.findUnique = jest.fn(() =>
        Promise.resolve({ id: 'ai1', assemblyId: 'a1', order: 1, addedDuringSession: true }),
      ) as never;
      const service = makeService(mocks);
      await service.remove('a1', 'ai1', ADMIN);
      expect(mocks.prisma.client.assemblyAgendaItem.delete).toHaveBeenCalled();
    });

    it('rejects removing a convocation point during the live session', async () => {
      const mocks = createMocks(makeAssembly({ status: 'in_corso' }));
      mocks.prisma.client.assemblyAgendaItem.findUnique = jest.fn(() =>
        Promise.resolve({ id: 'ai1', assemblyId: 'a1', order: 1, addedDuringSession: false }),
      ) as never;
      const service = makeService(mocks);
      await expect(service.remove('a1', 'ai1', ADMIN)).rejects.toThrow(ConflictException);
    });
  });

  describe('suggest', () => {
    it('returns default items for ordinaria', () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      const items = service.suggest('ordinaria');
      expect(items.length).toBe(5);
      expect(items[0]?.order).toBe(1);
    });

    it('returns empty for straordinaria', () => {
      const mocks = createMocks();
      const service = makeService(mocks);
      expect(service.suggest('straordinaria')).toEqual([]);
    });
  });
});
