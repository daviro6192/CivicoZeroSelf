import { Injectable } from '@nestjs/common';
import { GlobalSearchResultDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

const HIT_LIMIT = 5;

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async globalSearch(studioId: string, q: string): Promise<GlobalSearchResultDto> {
    const buildingMap = await this.studioBuildingMap(studioId);
    const buildingIds = Array.from(buildingMap.keys());
    const raw = await this.fetchAll(studioId, buildingIds, q);
    const nameOf = (id: string | null): string | undefined => (id ? buildingMap.get(id) : 'Tutti gli immobili');

    return {
      buildings: raw.buildings.map((b) => ({ id: b.id, name: b.name, address: b.address, city: b.city })),
      tickets: raw.tickets.map((t) => ({ id: t.id, title: t.title, buildingName: nameOf(t.buildingId) })),
      condomini: raw.condomini.map((c) => ({
        id: c.id,
        firstName: c.user.firstName,
        lastName: c.user.lastName,
        buildingName: nameOf(c.buildingId),
      })),
      assemblies: raw.assemblies.map((a) => ({ id: a.id, title: a.title, buildingName: nameOf(a.buildingId) })),
      suppliers: raw.suppliers.map((s) => ({ id: s.id, company: s.company, contact: s.contact })),
      maintenances: raw.maintenances.map((m) => ({ id: m.id, title: m.title, buildingName: nameOf(m.buildingId) })),
      documents: raw.documents.map((d) => ({ id: d.id, name: d.name, buildingName: nameOf(d.buildingId) })),
    };
  }

  private async fetchAll(
    studioId: string,
    buildingIds: string[],
    q: string,
  ): Promise<{
    buildings: { id: string; name: string; address: string; city: string }[];
    tickets: { id: string; title: string; buildingId: string }[];
    condomini: { id: string; buildingId: string; user: { firstName: string; lastName: string } }[];
    assemblies: { id: string; title: string; buildingId: string }[];
    suppliers: { id: string; company: string; contact: string }[];
    maintenances: { id: string; title: string; buildingId: string }[];
    documents: { id: string; name: string; buildingId: string | null }[];
  }> {
    const insensitive = (field: string): Record<string, { contains: string; mode: 'insensitive' }> => ({
      [field]: { contains: q, mode: 'insensitive' },
    });
    const [buildings, tickets, condomini, assemblies, suppliers, maintenances, documents] = await Promise.all([
      this.prisma.client.building.findMany({
        where: {
          studioId,
          isActive: true,
          OR: [insensitive('name'), insensitive('address'), insensitive('city')],
        },
        select: { id: true, name: true, address: true, city: true },
        take: HIT_LIMIT,
        orderBy: { name: 'asc' },
      }),
      this.prisma.client.ticket.findMany({
        where: { buildingId: { in: buildingIds }, ...insensitive('title') },
        select: { id: true, title: true, buildingId: true },
        take: HIT_LIMIT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.condomino.findMany({
        where: {
          buildingId: { in: buildingIds },
          isActive: true,
          user: { OR: [insensitive('firstName'), insensitive('lastName')] },
        },
        select: { id: true, buildingId: true, user: { select: { firstName: true, lastName: true } } },
        take: HIT_LIMIT,
      }),
      this.prisma.client.assembly.findMany({
        where: { buildingId: { in: buildingIds }, ...insensitive('title') },
        select: { id: true, title: true, buildingId: true },
        take: HIT_LIMIT,
        orderBy: { date: 'desc' },
      }),
      this.prisma.client.supplier.findMany({
        where: { studioId, OR: [insensitive('company'), insensitive('contact')] },
        select: { id: true, company: true, contact: true },
        take: HIT_LIMIT,
        orderBy: { company: 'asc' },
      }),
      this.prisma.client.maintenance.findMany({
        where: { buildingId: { in: buildingIds }, ...insensitive('title') },
        select: { id: true, title: true, buildingId: true },
        take: HIT_LIMIT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.document.findMany({
        where: {
          ...insensitive('name'),
          OR: [{ buildingId: { in: buildingIds } }, { buildingId: null, uploadedBy: { studioId } }],
        },
        select: { id: true, name: true, buildingId: true },
        take: HIT_LIMIT,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      buildings,
      tickets,
      condomini,
      assemblies,
      suppliers,
      maintenances,
      documents,
    };
  }

  private async studioBuildingMap(studioId: string): Promise<Map<string, string>> {
    const buildings = await this.prisma.client.building.findMany({
      where: { studioId, isActive: true },
      select: { id: true, name: true },
    });
    return new Map(buildings.map((b) => [b.id, b.name]));
  }
}
