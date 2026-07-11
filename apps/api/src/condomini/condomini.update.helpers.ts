import { ConflictException } from '@nestjs/common';
import { Titolo } from '@prisma/client';
import type { UpdateCondominoDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { resolveMainOnAttach, promoteSoleMember } from '../units/units-main.helpers';

type UnitAssignmentTx = Pick<PrismaService['client'], 'unitCondomino'>;
type UnitAssignmentInput = { unitId: string; titolo: string; isMain?: boolean };

async function assertNoOtherProprietario(tx: UnitAssignmentTx, unitId: string, condominoId: string): Promise<void> {
  const existing = await tx.unitCondomino.findFirst({
    where: { unitId, titolo: 'proprietario' as Titolo, NOT: { condominoId } },
  });
  if (existing) {
    throw new ConflictException('UNIT_ALREADY_HAS_PROPRIETARIO');
  }
}

// sostituisce le assegnazioni unita di un condomino impedendo un secondo proprietario sulla stessa
// unita: un solo titolo 'proprietario' per unita, mentre gli altri titoli possono coesistere.
// il flag main viene risolto per gruppo (primo membro automatico, richiesta esplicita trasferisce)
// e i gruppi rimasti orfani del principale promuovono l'eventuale membro unico superstite.
export async function replaceUnitAssignments(
  tx: UnitAssignmentTx,
  condominoId: string,
  assignments: UnitAssignmentInput[],
): Promise<void> {
  const previous = await tx.unitCondomino.findMany({
    where: { condominoId },
    select: { unitId: true, titolo: true, isMain: true },
  });
  await tx.unitCondomino.deleteMany({ where: { condominoId } });
  for (const a of assignments) {
    if (a.titolo === 'proprietario') {
      await assertNoOtherProprietario(tx, a.unitId, condominoId);
    }
    const isMain = await resolveMainOnAttach(tx, a.unitId, a.titolo as Titolo, a.isMain === true);
    await tx.unitCondomino.create({
      data: { unitId: a.unitId, condominoId, titolo: a.titolo as Titolo, isMain },
    });
  }
  for (const prev of previous.filter((p) => p.isMain)) {
    await promoteSoleMember(tx, prev.unitId, prev.titolo);
  }
}

export function buildUpdateFields(dto: UpdateCondominoDto): {
  userFields: Record<string, unknown>;
  condFields: Record<string, unknown>;
} {
  const userFields: Record<string, unknown> = {};
  const condFields: Record<string, unknown> = {};
  if (dto.firstName !== undefined) {
    userFields.firstName = dto.firstName;
  }
  if (dto.lastName !== undefined) {
    userFields.lastName = dto.lastName;
  }
  const keys = ['phone', 'codiceFiscale', 'dateOfBirth', 'placeOfBirth', 'residenza', 'sharingMethod'] as const;
  for (const key of keys) {
    if (dto[key] !== undefined) {
      condFields[key] = dto[key];
    }
  }
  if (dto.buildingId !== undefined) {
    condFields.buildingId = dto.buildingId;
  }
  return { userFields, condFields };
}
