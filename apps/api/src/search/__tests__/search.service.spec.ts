import { SearchService } from '../search.service';

const STUDIO_ID = 'studio-1';
const STUDIO_BUILDINGS = [
  { id: 'b1', name: 'Aurora' },
  { id: 'b2', name: 'Belvedere' },
];

function createPrismaMock(): {
  client: {
    building: { findMany: jest.Mock };
    ticket: { findMany: jest.Mock };
    condomino: { findMany: jest.Mock };
    assembly: { findMany: jest.Mock };
    supplier: { findMany: jest.Mock };
    maintenance: { findMany: jest.Mock };
    document: { findMany: jest.Mock };
  };
} {
  return {
    client: {
      building: {
        findMany: jest.fn((args: unknown) => {
          const { where } = args as { where: Record<string, unknown> };
          if ('OR' in where) {
            return Promise.resolve([{ id: 'b1', name: 'Aurora', address: 'Via Roma 1', city: 'Milano' }]);
          }
          return Promise.resolve(STUDIO_BUILDINGS);
        }),
      },
      ticket: {
        findMany: jest.fn(() => Promise.resolve([{ id: 't1', title: 'Riparazione', buildingId: 'b1' }])),
      },
      condomino: {
        findMany: jest.fn(() =>
          Promise.resolve([{ id: 'c1', buildingId: 'b2', user: { firstName: 'Mario', lastName: 'Rossi' } }]),
        ),
      },
      assembly: {
        findMany: jest.fn(() => Promise.resolve([{ id: 'a1', title: 'Assemblea Aurora', buildingId: 'b1' }])),
      },
      supplier: {
        findMany: jest.fn(() => Promise.resolve([{ id: 's1', company: 'Idraulico SRL', contact: 'Mario' }])),
      },
      maintenance: {
        findMany: jest.fn(() => Promise.resolve([{ id: 'm1', title: 'Pulizia caldaia', buildingId: 'b2' }])),
      },
      document: {
        findMany: jest.fn(() => Promise.resolve([{ id: 'd1', name: 'Verbale 2026.pdf', buildingId: 'b1' }])),
      },
    },
  };
}

describe('SearchService', () => {
  let service: SearchService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new SearchService(prisma as never);
  });

  it('returns hits grouped across all 7 entity types', async () => {
    const result = await service.globalSearch(STUDIO_ID, 'aur');

    expect(result.buildings).toEqual([{ id: 'b1', name: 'Aurora', address: 'Via Roma 1', city: 'Milano' }]);
    expect(result.tickets).toEqual([{ id: 't1', title: 'Riparazione', buildingName: 'Aurora' }]);
    expect(result.condomini).toEqual([{ id: 'c1', firstName: 'Mario', lastName: 'Rossi', buildingName: 'Belvedere' }]);
    expect(result.assemblies).toEqual([{ id: 'a1', title: 'Assemblea Aurora', buildingName: 'Aurora' }]);
    expect(result.suppliers).toEqual([{ id: 's1', company: 'Idraulico SRL', contact: 'Mario' }]);
    expect(result.maintenances).toEqual([{ id: 'm1', title: 'Pulizia caldaia', buildingName: 'Belvedere' }]);
    expect(result.documents).toEqual([{ id: 'd1', name: 'Verbale 2026.pdf', buildingName: 'Aurora' }]);
  });

  it('scopes per-building searches to studio buildings and supplier to studioId', async () => {
    await service.globalSearch(STUDIO_ID, 'mario');

    const ticketCall = prisma.client.ticket.findMany.mock.calls[0]?.[0] as { where: { buildingId: { in: string[] } } };
    expect(ticketCall.where.buildingId.in).toEqual(['b1', 'b2']);

    const condCall = prisma.client.condomino.findMany.mock.calls[0]?.[0] as { where: { buildingId: { in: string[] } } };
    expect(condCall.where.buildingId.in).toEqual(['b1', 'b2']);

    const supplierCall = prisma.client.supplier.findMany.mock.calls[0]?.[0] as { where: { studioId: string } };
    expect(supplierCall.where.studioId).toBe(STUDIO_ID);
  });
});
