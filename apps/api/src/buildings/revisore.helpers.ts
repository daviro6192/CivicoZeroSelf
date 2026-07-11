import { PrismaService } from '../prisma/prisma.service';

// DDL AC n.2692 (Riforma Condominio 2026): revisore obbligatorio oltre 20 unità immobiliari distinte.
export const REVISORE_UNITS_THRESHOLD = 20;

export async function recomputeRevisoreObbligatorio(prisma: PrismaService, buildingId: string): Promise<void> {
  const building = await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { unitsCount: true, revisoreObbligatorio: true },
  });
  if (!building) {
    return;
  }
  const actualUnits = await prisma.client.unit.count({ where: { buildingId } });
  const required = Math.max(actualUnits, building.unitsCount) > REVISORE_UNITS_THRESHOLD;
  if (required !== building.revisoreObbligatorio) {
    await prisma.client.building.update({
      where: { id: buildingId },
      data: { revisoreObbligatorio: required },
    });
  }
}
