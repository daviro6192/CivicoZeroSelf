import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssemblyRecord } from './assemblies.mappers';
import { unitMillesimiHolderId, UnitOwnerLink } from './millesimi-attribution.helpers';

export interface CondominoWithUnits {
  id: string;
  unitCondomini: { unit: { millesimi: { toNumber: () => number } | number; unitCondomini: UnitOwnerLink[] } }[];
}

// the roster (add/remove participants) can be changed only while the assembly is still a draft; once it is
// convoked or concluded the roster is frozen. the nominal start datetime no longer gates edits, so a draft
// whose planned date has already elapsed stays fully editable
export function assertEditableForParticipantChange(assembly: AssemblyRecord): void {
  if (assembly.status !== 'bozza') {
    throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
  }
}

function millesimiToNumber(value: { toNumber: () => number } | number): number {
  return typeof value === 'number' ? value : value.toNumber();
}

export function sumMillesimi(condomino: CondominoWithUnits): number {
  let total = 0;
  for (const uc of condomino.unitCondomini) {
    if (unitMillesimiHolderId(uc.unit.unitCondomini) === condomino.id) {
      total += millesimiToNumber(uc.unit.millesimi);
    }
  }
  return total;
}

export async function fetchCondominoWithUnits(
  prisma: PrismaService,
  condominoId: string,
  buildingId: string,
): Promise<CondominoWithUnits | null> {
  const c = await prisma.client.condomino.findFirst({
    where: { id: condominoId, buildingId },
    include: {
      unitCondomini: {
        include: {
          unit: {
            select: {
              millesimi: true,
              unitCondomini: { select: { condominoId: true, titolo: true, isMain: true } },
            },
          },
        },
      },
    },
  });
  return c as CondominoWithUnits | null;
}

export async function recalcTotalMillesimi(prisma: PrismaService, assemblyId: string): Promise<number> {
  const agg = await prisma.client.assemblyParticipant.aggregate({
    where: { assemblyId },
    _sum: { millesimi: true },
  });
  const total = Number(agg._sum.millesimi ?? 0);
  await prisma.client.assembly.update({
    where: { id: assemblyId },
    data: { totalMillesimi: total },
  });
  return total;
}

export function assertNotAlreadyParticipant(assembly: AssemblyRecord, condominoId: string): void {
  const exists = (assembly.participants ?? []).some((p) => p.condominoId === condominoId);
  if (exists) {
    throw new BadRequestException('PARTICIPANT_ALREADY_EXISTS');
  }
}
