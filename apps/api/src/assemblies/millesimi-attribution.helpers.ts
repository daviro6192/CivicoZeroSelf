import { MAIN_OWNER_TITOLI } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface UnitOwnerLink {
  condominoId: string;
  titolo: Titolo;
  isMain: boolean;
}

export interface UnitWithOwners {
  millesimi: { toNumber: () => number } | number;
  unitCondomini: UnitOwnerLink[];
}

// A unit's millesimi belong to a single holder: the main owner of the owner group.
// Deterministic fallbacks keep the data from being lost when the isMain flag is missing
// (legacy co-ownership) or when only non-owner titoli are linked to the unit.
export function unitMillesimiHolderId(links: UnitOwnerLink[]): string | null {
  const owners = links.filter((l) => MAIN_OWNER_TITOLI.includes(l.titolo));
  const mainOwner = owners.find((l) => l.isMain);
  if (mainOwner) {
    return mainOwner.condominoId;
  }
  const proprietario = owners.find((l) => l.titolo === 'proprietario');
  if (proprietario) {
    return proprietario.condominoId;
  }
  const firstOwner = owners[0];
  if (firstOwner) {
    return firstOwner.condominoId;
  }
  const anyMain = links.find((l) => l.isMain);
  if (anyMain) {
    return anyMain.condominoId;
  }
  const firstLink = links[0];
  return firstLink ? firstLink.condominoId : null;
}

function toNumber(value: { toNumber: () => number } | number): number {
  return typeof value === 'number' ? value : value.toNumber();
}

// Maps each condomino to the millesimi they actually hold (sum of the units where they
// are the holder). Co-owners that are not the holder do not carry any millesimi.
export function computeMillesimiByCondomino(units: UnitWithOwners[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const unit of units) {
    const holder = unitMillesimiHolderId(unit.unitCondomini);
    if (holder === null) {
      continue;
    }
    map.set(holder, (map.get(holder) ?? 0) + toNumber(unit.millesimi));
  }
  return map;
}

// Builds the initial participant list for a new assembly: every active condomino takes
// part, but the unit millesimi go only to the holder, so co-owners never double count.
export async function buildInitialParticipants(
  prisma: PrismaService,
  buildingId: string,
): Promise<{ participants: { condominoId: string; millesimi: number }[]; totalMillesimi: number }> {
  const [condomini, units] = await Promise.all([
    prisma.client.condomino.findMany({ where: { buildingId, isActive: true }, select: { id: true } }),
    prisma.client.unit.findMany({
      where: { buildingId },
      select: { millesimi: true, unitCondomini: { select: { condominoId: true, titolo: true, isMain: true } } },
    }),
  ]);
  const byCondomino = computeMillesimiByCondomino(units);
  const participants = condomini.map((c) => ({ condominoId: c.id, millesimi: byCondomino.get(c.id) ?? 0 }));
  const totalMillesimi = participants.reduce((sum, p) => sum + p.millesimi, 0);
  return { participants, totalMillesimi };
}
