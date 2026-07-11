import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssemblyRecord, toNum } from './assemblies.mappers';
import { computeIntervened, RsvpAwareParticipant, VotingParticipant } from './assembly-voting';

export const MIN_NOTICE_DAYS = 5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function assertMinimumNotice(assemblyDate: Date): void {
  const now = Date.now();
  const diff = assemblyDate.getTime() - now;
  if (diff < MIN_NOTICE_DAYS * MS_PER_DAY) {
    throw new BadRequestException('MINIMUM_NOTICE_NOT_MET');
  }
}

export function computeMinAssemblyDate(now: Date = new Date()): Date {
  const min = new Date(now.getTime() + MIN_NOTICE_DAYS * MS_PER_DAY);
  min.setHours(0, 0, 0, 0);
  return min;
}

export function toVotingParticipants(assembly: AssemblyRecord): VotingParticipant[] {
  return (assembly.participants ?? []).map((p) => ({
    id: p.id,
    condominoId: p.condominoId,
    millesimi: toNum(p.millesimi),
    present: p.present,
    delegateToId: p.delegateToId,
  }));
}

export function toRsvpAwareParticipants(assembly: AssemblyRecord): RsvpAwareParticipant[] {
  return (assembly.participants ?? []).map((p) => ({
    id: p.id,
    condominoId: p.condominoId,
    millesimi: toNum(p.millesimi),
    present: p.present,
    delegateToId: p.delegateToId,
    rsvpStatus: p.rsvpStatus,
  }));
}

export function hasApprovedBudgetResolution(assembly: AssemblyRecord): boolean {
  return (assembly.resolutions ?? []).some((r) => r.approved);
}

export async function recalcPresentMillesimi(prisma: PrismaService, assemblyId: string): Promise<void> {
  const participants = await prisma.client.assemblyParticipant.findMany({
    where: { assemblyId },
  });
  const voting: VotingParticipant[] = participants.map((p) => ({
    id: p.id,
    condominoId: p.condominoId,
    millesimi: toNum(p.millesimi),
    present: p.present,
    delegateToId: p.delegateToId,
  }));
  const intervened = computeIntervened(voting);
  await prisma.client.assembly.update({
    where: { id: assemblyId },
    data: { presentMillesimi: intervened.millesimi },
  });
}
