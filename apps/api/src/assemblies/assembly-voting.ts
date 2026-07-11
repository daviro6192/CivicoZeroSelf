import { ConvocationType, MajorityType } from '@civicozero/shared';

/**
 * Participant snapshot used by voting math.
 * `delegateToId` points to another participant's condomino id; the delegate
 * inherits the delegator's millesimi when computing the intervened share.
 */
export interface VotingParticipant {
  id: string;
  condominoId: string;
  millesimi: number;
  present: boolean;
  delegateToId: string | null;
}

export interface IntervenedTotals {
  heads: number;
  millesimi: number;
}

/**
 * Returns the number of heads and millesimi that are considered "intervened"
 * (art 1136 c.c.) — a participant is intervened when present in person, or
 * when delegated to another participant who is present.
 */
export function computeIntervened(participants: VotingParticipant[]): IntervenedTotals {
  const byCondominoId = new Map(participants.map((p) => [p.condominoId, p]));
  let heads = 0;
  let millesimi = 0;
  for (const p of participants) {
    if (p.present) {
      heads += 1;
      millesimi += p.millesimi;
      continue;
    }
    if (p.delegateToId) {
      const delegate = byCondominoId.get(p.delegateToId);
      if (delegate && delegate.present) {
        heads += 1;
        millesimi += p.millesimi;
      }
    }
  }
  return { heads, millesimi };
}

export interface QuorumResult {
  reached: boolean;
  required: number;
  intervenedMillesimi: number;
  intervenedHeads: number;
  requiredHeads: number;
}

/**
 * Required millesimi for quorum based on convocation (art 1136 c.c.).
 * First call: majority of heads + 2/3 of millesimi (667/1000).
 * Second call: 1/3 of heads + 1/3 of millesimi (334/1000).
 */
export function quorumRequirement(
  convocation: ConvocationType,
  totalParticipants: number,
  totalMillesimi: number,
): { millesimi: number; heads: number } {
  if (convocation === 'first') {
    return {
      millesimi: Math.ceil((totalMillesimi * 2) / 3),
      heads: Math.floor(totalParticipants / 2) + 1,
    };
  }
  return {
    millesimi: Math.ceil(totalMillesimi / 3),
    heads: Math.ceil(totalParticipants / 3),
  };
}

export interface RsvpAwareParticipant extends VotingParticipant {
  rsvpStatus: string;
}

/**
 * Estimates how many heads/millesimi will likely intervene based on RSVP responses.
 * Counts confirmed participants and the millesimi of those who delegated to a confirmed one.
 */
export function estimateQuorum(participants: RsvpAwareParticipant[]): IntervenedTotals {
  const confirmedByCondominoId = new Map(
    participants.filter((p) => p.rsvpStatus === 'confirmed').map((p) => [p.condominoId, p]),
  );
  let heads = 0;
  let millesimi = 0;
  for (const p of participants) {
    if (p.rsvpStatus === 'confirmed') {
      heads += 1;
      millesimi += p.millesimi;
      continue;
    }
    if (p.delegateToId && confirmedByCondominoId.has(p.delegateToId)) {
      heads += 1;
      millesimi += p.millesimi;
    }
  }
  return { heads, millesimi };
}

/**
 * Picks the convocation that should be active based on current time vs scheduled
 * call times. Defaults to 'first' if first/second call are missing or in the future.
 */
export function pickConvocation(
  firstCall: Date | null | undefined,
  secondCall: Date | null | undefined,
  now: Date = new Date(),
): ConvocationType {
  if (secondCall && secondCall.getTime() <= now.getTime()) {
    return 'second';
  }
  if (firstCall && firstCall.getTime() <= now.getTime()) {
    return 'first';
  }
  return 'first';
}

/**
 * Checks whether the assembly has reached quorum for a given convocation.
 */
export function checkQuorum(
  convocation: ConvocationType,
  participants: VotingParticipant[],
  totalMillesimi: number,
): QuorumResult {
  const intervened = computeIntervened(participants);
  const req = quorumRequirement(convocation, participants.length, totalMillesimi);
  return {
    reached: intervened.millesimi >= req.millesimi && intervened.heads >= req.heads,
    required: req.millesimi,
    requiredHeads: req.heads,
    intervenedMillesimi: intervened.millesimi,
    intervenedHeads: intervened.heads,
  };
}

/**
 * Evaluates whether a resolution is approved based on the majority type.
 * Thresholds reference art 1136 Codice Civile italiano.
 *
 * - ordinaria: majority of votes AND at least 500/1000 millesimi in favor (art 1136 c.3)
 * - qualificata: at least 500/1000 millesimi in favor
 * - speciale: at least 667/1000 millesimi in favor (art 1136 c.4/5)
 * - unanime: all millesimi in favor (1000/1000)
 */
export function isResolutionApproved(
  majorityType: MajorityType,
  votesFor: number,
  votesAgainst: number,
  totalMillesimi: number,
): boolean {
  const half = totalMillesimi / 2;
  const twoThirds = (totalMillesimi * 2) / 3;
  switch (majorityType) {
    case 'ordinaria':
      return votesFor > votesAgainst && votesFor >= half;
    case 'qualificata':
      return votesFor >= half;
    case 'speciale':
      return votesFor >= twoThirds;
    case 'unanime':
      return votesFor >= totalMillesimi;
  }
}
