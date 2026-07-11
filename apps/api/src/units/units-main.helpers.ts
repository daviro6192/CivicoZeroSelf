import { ConflictException } from '@nestjs/common';
import { MAIN_OWNER_TITOLI, MAIN_TENANT_TITOLI } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type MainTx = Pick<PrismaService['client'], 'unitCondomino'>;

// ritorna i titoli del gruppo main (proprietari o affittuari) a cui appartiene il titolo,
// oppure null se il titolo non e eleggibile come principale (nudo proprietario, usufruttuario).
export function mainGroupTitoli(titolo: Titolo): Titolo[] | null {
  if (MAIN_OWNER_TITOLI.includes(titolo)) {
    return [...MAIN_OWNER_TITOLI];
  }
  if (MAIN_TENANT_TITOLI.includes(titolo)) {
    return [...MAIN_TENANT_TITOLI];
  }
  return null;
}

export function sameMainGroup(a: Titolo, b: Titolo): boolean {
  return mainGroupTitoli(a)?.includes(b) ?? false;
}

// risolve il flag main quando una assegnazione entra in un gruppo: primo membro -> main
// automatico; richiesta esplicita -> il flag viene trasferito dal principale corrente;
// titolo non eleggibile con richiesta esplicita -> conflitto.
export async function resolveMainOnAttach(
  tx: MainTx,
  unitId: string,
  titolo: Titolo,
  requested: boolean,
): Promise<boolean> {
  const group = mainGroupTitoli(titolo);
  if (!group) {
    if (requested) {
      throw new ConflictException('MAIN_NOT_ALLOWED_FOR_TITOLO');
    }
    return false;
  }
  const members = await tx.unitCondomino.count({ where: { unitId, titolo: { in: group } } });
  if (members === 0) {
    return true;
  }
  if (requested) {
    await tx.unitCondomino.updateMany({
      where: { unitId, titolo: { in: group }, isMain: true },
      data: { isMain: false },
    });
    return true;
  }
  return false;
}

export interface UnitCondominoLink {
  titolo: Titolo;
  isMain: boolean;
}

export interface AssignmentUpdateParams {
  unitId: string;
  condominoId: string;
  link: UnitCondominoLink;
  newTitolo: Titolo;
  requestedMain: boolean;
}

// applica cambio titolo e flag main su una assegnazione esistente: cambiando gruppo il flag
// viene ricalcolato (e il vecchio gruppo promuove l'eventuale membro unico), nello stesso
// gruppo la richiesta esplicita trasferisce il flag dal principale corrente.
export async function applyAssignmentUpdate(tx: MainTx, params: AssignmentUpdateParams): Promise<void> {
  const { unitId, condominoId, link, newTitolo, requestedMain } = params;
  const groupChanged = !sameMainGroup(newTitolo, link.titolo);
  let isMain = link.isMain;
  if (groupChanged || (requestedMain && !link.isMain)) {
    isMain = await resolveMainOnAttach(tx, unitId, newTitolo, requestedMain);
  }
  await tx.unitCondomino.update({
    where: { unitId_condominoId: { unitId, condominoId } },
    data: { titolo: newTitolo, isMain },
  });
  if (groupChanged && link.isMain) {
    await promoteSoleMember(tx, unitId, link.titolo);
  }
}

// vincolo storico: al massimo un titolo 'proprietario' per unita (i comproprietari coesistono)
export async function ensureNoExistingProprietario(
  tx: MainTx,
  unitId: string,
  excludeCondominoId?: string,
): Promise<void> {
  const existingProprietario = await tx.unitCondomino.findFirst({
    where: {
      unitId,
      titolo: 'proprietario' as Titolo,
      ...(excludeCondominoId ? { NOT: { condominoId: excludeCondominoId } } : {}),
    },
  });
  if (existingProprietario) {
    throw new ConflictException('UNIT_ALREADY_HAS_PROPRIETARIO');
  }
}

// quando il principale di un gruppo viene rimosso o cambia gruppo: se resta un solo membro
// diventa main d'ufficio, con piu membri la scelta resta all'amministratore.
export async function promoteSoleMember(tx: MainTx, unitId: string, titolo: Titolo): Promise<void> {
  const group = mainGroupTitoli(titolo);
  if (!group) {
    return;
  }
  const members = await tx.unitCondomino.findMany({
    where: { unitId, titolo: { in: group } },
    select: { id: true, isMain: true },
  });
  const only = members[0];
  if (members.length === 1 && only && !only.isMain) {
    await tx.unitCondomino.update({ where: { id: only.id }, data: { isMain: true } });
  }
}
