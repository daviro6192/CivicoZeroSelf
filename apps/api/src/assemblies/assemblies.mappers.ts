import {
  AssemblyResponseDto,
  AssemblyAgendaItemResponseDto,
  ParticipantResponseDto,
  ResolutionResponseDto,
} from '@civicozero/shared';
import { estimateQuorum } from './assembly-voting';

export interface AgendaItemRecord {
  id: string;
  assemblyId: string;
  title: string;
  description: string | null;
  discussion?: string | null;
  order: number;
  documentId: string | null;
  addedDuringSession?: boolean;
}

export interface ParticipantRecord {
  id: string;
  assemblyId: string;
  condominoId: string;
  millesimi: { toNumber: () => number } | number;
  present: boolean;
  delegateToId: string | null;
  rsvpStatus: string;
  condomino?: { user: { firstName: string; lastName: string } } | null;
}

export interface ResolutionRecord {
  id: string;
  assemblyId: string;
  title: string;
  description: string | null;
  majorityType: string;
  approved: boolean;
  votesFor: { toNumber: () => number } | number;
  votesAgainst: { toNumber: () => number } | number;
}

export interface AssemblyRecord {
  id: string;
  title: string;
  type: string;
  status: string;
  date: Date;
  time: string;
  endTime: string | null;
  location: string;
  firstCall: Date | null;
  secondCall: Date | null;
  convocation: string | null;
  convocationDate: Date | null;
  heldDate: Date | null;
  minutesSentAt: Date | null;
  totalMillesimi: { toNumber: () => number } | number;
  presentMillesimi: { toNumber: () => number } | number;
  quorumRequired: { toNumber: () => number } | number;
  quorumReached: boolean;
  presidentId: string | null;
  secretaryId: string | null;
  annualReportId: string | null;
  buildingId: string;
  createdAt: Date;
  building?: { name: string; studioId: string } | null;
  agendaItems?: AgendaItemRecord[];
  participants?: ParticipantRecord[];
  resolutions?: ResolutionRecord[];
  _count?: { participants: number };
}

// createdAt groups co-owners with the main owner; condomino id is a stable tie-break so that
// bulk-imported rows (identical createdAt) keep a deterministic order across remove/re-add.
const PARTICIPANT_ORDER_BY: ({ condomino: { createdAt: 'asc' } } | { condomino: { id: 'asc' } })[] = [
  { condomino: { createdAt: 'asc' } },
  { condomino: { id: 'asc' } },
];

export const ASSEMBLY_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  participants: {
    select: {
      id: true,
      assemblyId: true,
      condominoId: true,
      millesimi: true,
      present: true,
      delegateToId: true,
      rsvpStatus: true,
    },
    orderBy: PARTICIPANT_ORDER_BY,
  },
  _count: { select: { participants: true } },
} as const;

export const ASSEMBLY_FULL_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  agendaItems: { orderBy: { order: 'asc' } },
  participants: {
    include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
    orderBy: PARTICIPANT_ORDER_BY,
  },
  resolutions: true,
  _count: { select: { participants: true } },
} as const;

export function toNum(v: unknown): number {
  if (typeof v === 'object' && v && 'toNumber' in v) {
    return (v as { toNumber: () => number }).toNumber();
  }
  return Number(v ?? 0);
}

export function mapAgendaItem(a: AgendaItemRecord): AssemblyAgendaItemResponseDto {
  const dto = new AssemblyAgendaItemResponseDto();
  dto.id = a.id;
  dto.assemblyId = a.assemblyId;
  dto.title = a.title;
  dto.description = a.description ?? undefined;
  dto.discussion = a.discussion ?? undefined;
  dto.order = a.order;
  dto.documentId = a.documentId ?? undefined;
  dto.addedDuringSession = a.addedDuringSession ?? false;
  return dto;
}

export function mapParticipant(p: ParticipantRecord): ParticipantResponseDto {
  const dto = new ParticipantResponseDto();
  dto.id = p.id;
  dto.assemblyId = p.assemblyId;
  dto.condominoId = p.condominoId;
  dto.condominoName = p.condomino?.user ? `${p.condomino.user.firstName} ${p.condomino.user.lastName}` : '';
  dto.millesimi = toNum(p.millesimi);
  dto.present = p.present;
  if (p.delegateToId) {
    dto.delegation = p.delegateToId;
  }
  dto.rsvpStatus = p.rsvpStatus as ParticipantResponseDto['rsvpStatus'];
  return dto;
}

export function mapResolution(r: ResolutionRecord): ResolutionResponseDto {
  const dto = new ResolutionResponseDto();
  dto.id = r.id;
  dto.assemblyId = r.assemblyId;
  dto.title = r.title;
  dto.description = r.description ?? undefined;
  dto.majorityType = r.majorityType as ResolutionResponseDto['majorityType'];
  dto.approved = r.approved;
  dto.votesFor = toNum(r.votesFor);
  dto.votesAgainst = toNum(r.votesAgainst);
  return dto;
}

function setQuorumFields(dto: AssemblyResponseDto, a: AssemblyRecord): void {
  dto.totalMillesimi = toNum(a.totalMillesimi);
  dto.presentMillesimi = toNum(a.presentMillesimi);
  dto.quorumRequired = toNum(a.quorumRequired);
  dto.quorumReached = a.quorumReached;
  if (a.status === 'convocata' && a.participants) {
    const estimated = estimateQuorum(
      a.participants.map((p) => ({
        id: p.id,
        condominoId: p.condominoId,
        millesimi: toNum(p.millesimi),
        present: p.present,
        delegateToId: p.delegateToId,
        rsvpStatus: p.rsvpStatus,
      })),
    );
    dto.estimatedPresentMillesimi = estimated.millesimi;
    dto.estimatedPresentHeads = estimated.heads;
  }
}

function isoOrUndef(d: Date | null): string | undefined {
  return d?.toISOString() ?? undefined;
}

function setDates(dto: AssemblyResponseDto, a: AssemblyRecord): void {
  dto.firstCall = isoOrUndef(a.firstCall);
  dto.secondCall = isoOrUndef(a.secondCall);
  dto.convocationDate = isoOrUndef(a.convocationDate);
  dto.heldDate = isoOrUndef(a.heldDate);
  dto.minutesSentAt = isoOrUndef(a.minutesSentAt);
}

function setIds(dto: AssemblyResponseDto, a: AssemblyRecord): void {
  dto.convocation = (a.convocation as AssemblyResponseDto['convocation']) ?? undefined;
  dto.presidentId = a.presidentId ?? undefined;
  dto.secretaryId = a.secretaryId ?? undefined;
  dto.annualReportId = a.annualReportId ?? undefined;
}

function setRelations(dto: AssemblyResponseDto, a: AssemblyRecord): void {
  if (a.agendaItems) {
    dto.agendaItems = a.agendaItems.map(mapAgendaItem);
  }
  if (a.participants) {
    dto.participants = a.participants.map(mapParticipant);
    const nameByCondominoId = new Map(dto.participants.map((p) => [p.condominoId, p.condominoName]));
    for (const p of dto.participants) {
      const name = p.delegation ? nameByCondominoId.get(p.delegation) : undefined;
      if (name) {
        p.delegationName = name;
      }
    }
  }
  if (a.resolutions) {
    dto.resolutions = a.resolutions.map(mapResolution);
  }
}

export function mapToResponse(a: AssemblyRecord): AssemblyResponseDto {
  const dto = new AssemblyResponseDto();
  dto.id = a.id;
  dto.title = a.title;
  dto.buildingId = a.buildingId;
  dto.buildingName = a.building?.name ?? '';
  dto.type = a.type as AssemblyResponseDto['type'];
  dto.status = a.status as AssemblyResponseDto['status'];
  dto.date = a.date.toISOString();
  dto.time = a.time;
  dto.endTime = a.endTime ?? undefined;
  dto.location = a.location;
  setQuorumFields(dto, a);
  setDates(dto, a);
  setIds(dto, a);
  setRelations(dto, a);
  dto.participantsCount = a._count?.participants ?? a.participants?.length;
  dto.createdAt = a.createdAt.toISOString();
  return dto;
}
