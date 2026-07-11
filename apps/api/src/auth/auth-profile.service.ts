import { Injectable } from '@nestjs/common';
import { MyBuildingDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserBuildings(userId: string): Promise<MyBuildingDto[]> {
    const condomini = await this.prisma.client.condomino.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, buildingId: true },
    });
    const buildings = await this.prisma.client.building.findMany({
      where: { id: { in: condomini.map((c) => c.buildingId) } },
      select: { id: true, name: true, studio: { select: { name: true } } },
    });
    const byId = new Map(buildings.map((b) => [b.id, b]));
    return condomini.map((c) => {
      const building = byId.get(c.buildingId);
      return {
        buildingId: c.buildingId,
        buildingName: building?.name ?? '',
        condominoId: c.id,
        studioName: building?.studio.name ?? '',
      };
    });
  }

  async getUserProperties(userId: string): Promise<Record<string, unknown>[]> {
    const condomini = await this.prisma.client.condomino.findMany({
      where: { userId },
      include: {
        unitCondomini: {
          include: {
            unit: { include: { building: { select: { id: true, name: true, address: true, city: true } } } },
          },
        },
      },
    });
    return condomini.flatMap((condomino) =>
      condomino.unitCondomini.map((uc) => ({ ...uc.unit, titolo: uc.titolo }) as unknown as Record<string, unknown>),
    );
  }

  async getUserStudios(userId: string): Promise<Record<string, unknown>[]> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      include: { studio: { include: { plan: { select: { name: true } } } } },
    });
    if (!user?.studio) {
      return [];
    }
    return [{ ...user.studio, plan: user.studio.plan.name } as unknown as Record<string, unknown>];
  }
}
