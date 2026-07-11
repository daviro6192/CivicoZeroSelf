import { PrismaService } from '../prisma/prisma.service';
import { toNum, AssemblyRecord } from './assemblies.mappers';
import { MinutesData } from './assemblies.pdf.service';

type MinutesParticipant = NonNullable<AssemblyRecord['participants']>[number];
type MinutesAgendaItem = NonNullable<AssemblyRecord['agendaItems']>[number];
type MinutesResolution = NonNullable<AssemblyRecord['resolutions']>[number];

// progressive minutes number per studio per year, taken at send time (minutesSentAt): it is the
// position among the studio assemblies whose minutes were sent in the same year
export async function computeMinutesProtocol(
  prisma: PrismaService,
  assembly: AssemblyRecord,
): Promise<{ number: number; year: number } | undefined> {
  const sentAt = assembly.minutesSentAt;
  const studioId = assembly.building?.studioId;
  if (!sentAt || !studioId) {
    return undefined;
  }
  const year = sentAt.getFullYear();
  const number = await prisma.client.assembly.count({
    where: {
      building: { studioId },
      minutesSentAt: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1), lte: sentAt },
    },
  });
  return { number, year };
}

export function mapMinutesAgenda(items: MinutesAgendaItem[]): MinutesData['agendaItems'] {
  return items.map((a) => ({
    order: a.order,
    title: a.title,
    description: a.description ?? undefined,
    discussion: a.discussion ?? undefined,
    addedDuringSession: a.addedDuringSession ?? false,
  }));
}

export function mapMinutesParticipants(
  participants: MinutesParticipant[],
  nameByCondominoId: Map<string, string>,
): MinutesData['participants'] {
  return participants.map((p) => ({
    name: p.condomino?.user ? `${p.condomino.user.firstName} ${p.condomino.user.lastName}` : '',
    millesimi: toNum(p.millesimi),
    present: p.present,
    delegation: p.delegateToId ? nameByCondominoId.get(p.delegateToId) || p.delegateToId : undefined,
  }));
}

export function mapMinutesResolutions(resolutions: MinutesResolution[]): MinutesData['resolutions'] {
  return resolutions.map((r) => ({
    title: r.title,
    approved: r.approved,
    votesFor: toNum(r.votesFor),
    votesAgainst: toNum(r.votesAgainst),
    majorityType: r.majorityType,
    description: r.description ?? undefined,
  }));
}

function fullName(p: MinutesParticipant): string {
  return p.condomino?.user ? `${p.condomino.user.firstName} ${p.condomino.user.lastName}` : '';
}

function resolveOfficers(
  assembly: AssemblyRecord,
  nameByCondominoId: Map<string, string>,
): { president?: string; secretary?: string } {
  return {
    president: assembly.presidentId ? nameByCondominoId.get(assembly.presidentId) || undefined : undefined,
    secretary: assembly.secretaryId ? nameByCondominoId.get(assembly.secretaryId) || undefined : undefined,
  };
}

// the minutes report the date the assembly was actually held; fall back to the scheduled date for legacy records
export async function assembleMinutesData(
  prisma: PrismaService,
  assembly: AssemblyRecord,
  customText?: string,
): Promise<MinutesData> {
  const participants = assembly.participants ?? [];
  const nameByCondominoId = new Map(participants.map((p) => [p.condominoId, fullName(p)]));
  const { president, secretary } = resolveOfficers(assembly, nameByCondominoId);
  const protocol = await computeMinutesProtocol(prisma, assembly);
  return {
    title: assembly.title,
    assemblyType: assembly.type,
    protocolNumber: protocol?.number,
    protocolYear: protocol?.year,
    date: (assembly.heldDate ?? assembly.date).toISOString(),
    time: assembly.time,
    endTime: assembly.endTime ?? undefined,
    location: assembly.location,
    convocation: assembly.convocation ?? 'first',
    quorumReached: assembly.quorumReached,
    presentMillesimi: toNum(assembly.presentMillesimi),
    totalMillesimi: toNum(assembly.totalMillesimi),
    president,
    secretary,
    agendaItems: mapMinutesAgenda(assembly.agendaItems ?? []),
    participants: mapMinutesParticipants(participants, nameByCondominoId),
    resolutions: mapMinutesResolutions(assembly.resolutions ?? []),
    customText,
  };
}
