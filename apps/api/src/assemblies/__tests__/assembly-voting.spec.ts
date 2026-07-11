import {
  computeIntervened,
  quorumRequirement,
  checkQuorum,
  isResolutionApproved,
  pickConvocation,
  estimateQuorum,
  VotingParticipant,
  RsvpAwareParticipant,
} from '../assembly-voting';

function p(id: string, millesimi: number, present: boolean, delegateToId: string | null = null): VotingParticipant {
  return { id, condominoId: `c-${id}`, millesimi, present, delegateToId };
}

describe('computeIntervened', () => {
  it('returns zero when no one is present', () => {
    const result = computeIntervened([p('a', 300, false), p('b', 700, false)]);
    expect(result).toEqual({ heads: 0, millesimi: 0 });
  });

  it('counts physically present participants', () => {
    const result = computeIntervened([p('a', 300, true), p('b', 400, true), p('c', 300, false)]);
    expect(result).toEqual({ heads: 2, millesimi: 700 });
  });

  it('adds delegator millesimi to intervened totals when delegate is present', () => {
    const result = computeIntervened([p('a', 300, true), p('b', 200, false, 'c-a'), p('c', 500, false)]);
    expect(result).toEqual({ heads: 2, millesimi: 500 });
  });

  it('ignores delegation when the delegate is absent', () => {
    const result = computeIntervened([p('a', 300, false), p('b', 200, false, 'c-a'), p('c', 500, true)]);
    expect(result).toEqual({ heads: 1, millesimi: 500 });
  });

  it('handles delegation chains by only counting direct delegate presence', () => {
    const result = computeIntervened([p('a', 100, true), p('b', 200, false, 'c-a'), p('c', 300, false, 'c-b')]);
    // c delegates to b but b is not physically present, so c is not intervened
    expect(result).toEqual({ heads: 2, millesimi: 300 });
  });

  it('resolves delegation by condomino id, not participant id', () => {
    const result = computeIntervened([p('a', 300, true), p('b', 200, false, 'a')]);
    // 'a' is a participant id, not a condomino id: delegation must not count
    expect(result).toEqual({ heads: 1, millesimi: 300 });
  });
});

describe('quorumRequirement', () => {
  it('first call: majority heads and two-thirds millesimi', () => {
    expect(quorumRequirement('first', 10, 1000)).toEqual({ millesimi: 667, heads: 6 });
  });

  it('first call with odd heads', () => {
    expect(quorumRequirement('first', 5, 1000)).toEqual({ millesimi: 667, heads: 3 });
  });

  it('second call: one third heads and one third millesimi', () => {
    expect(quorumRequirement('second', 9, 1000)).toEqual({ millesimi: 334, heads: 3 });
  });

  it('second call rounds up fractional thirds', () => {
    expect(quorumRequirement('second', 10, 1000)).toEqual({ millesimi: 334, heads: 4 });
  });
});

describe('checkQuorum', () => {
  const makeBuilding = (): VotingParticipant[] => [
    p('a', 250, true),
    p('b', 250, true),
    p('c', 250, false),
    p('d', 250, false),
  ];

  it('first convocation reaches quorum with majority heads and two-thirds millesimi', () => {
    const participants = makeBuilding();
    participants[2] = p('c', 250, true);
    const result = checkQuorum('first', participants, 1000);
    expect(result.reached).toBe(true);
    expect(result.intervenedMillesimi).toBe(750);
    expect(result.intervenedHeads).toBe(3);
  });

  it('first convocation fails with only 500 millesimi, below the two-thirds threshold', () => {
    const result = checkQuorum('first', makeBuilding(), 1000);
    expect(result.reached).toBe(false);
    expect(result.intervenedMillesimi).toBe(500);
    expect(result.required).toBe(667);
    expect(result.intervenedHeads).toBe(2);
    expect(result.requiredHeads).toBe(3);
  });

  it('second convocation reaches quorum with one third heads and millesimi', () => {
    const participants: VotingParticipant[] = [
      p('a', 100, true),
      p('b', 100, true),
      p('c', 100, false),
      p('d', 100, false),
      p('e', 100, false),
      p('f', 100, false),
      p('g', 150, false),
      p('h', 150, false),
      p('i', 100, false),
      p('j', 100, false),
    ];
    const result = checkQuorum('second', participants, 1000);
    expect(result.intervenedHeads).toBe(2);
    expect(result.requiredHeads).toBe(4);
    expect(result.reached).toBe(false);
  });

  it('second convocation succeeds when quorum is met via delegation', () => {
    const participants: VotingParticipant[] = [
      p('a', 200, true),
      p('b', 200, false, 'c-a'),
      p('c', 200, true),
      p('d', 200, false),
      p('e', 200, false),
    ];
    const result = checkQuorum('second', participants, 1000);
    expect(result.intervenedMillesimi).toBe(600);
    expect(result.intervenedHeads).toBe(3);
    expect(result.reached).toBe(true);
  });
});

describe('estimateQuorum', () => {
  function rsvp(
    id: string,
    millesimi: number,
    rsvpStatus: string,
    delegateToId: string | null = null,
  ): RsvpAwareParticipant {
    return { id, condominoId: `c-${id}`, millesimi, present: false, delegateToId, rsvpStatus };
  }

  it('counts confirmed participants only', () => {
    const result = estimateQuorum([
      rsvp('a', 300, 'confirmed'),
      rsvp('b', 200, 'declined'),
      rsvp('c', 500, 'no_response'),
    ]);
    expect(result).toEqual({ heads: 1, millesimi: 300 });
  });

  it('counts delegators of confirmed participants', () => {
    const result = estimateQuorum([
      rsvp('a', 300, 'confirmed'),
      rsvp('b', 200, 'no_response', 'c-a'),
      rsvp('c', 500, 'declined'),
    ]);
    expect(result).toEqual({ heads: 2, millesimi: 500 });
  });

  it('returns zero when nobody confirmed', () => {
    const result = estimateQuorum([rsvp('a', 100, 'no_response'), rsvp('b', 200, 'maybe')]);
    expect(result).toEqual({ heads: 0, millesimi: 0 });
  });
});

describe('pickConvocation', () => {
  it('returns first when both calls are in the future', () => {
    const now = new Date('2026-04-28T10:00:00Z');
    const first = new Date('2026-04-28T18:00:00Z');
    const second = new Date('2026-04-28T19:00:00Z');
    expect(pickConvocation(first, second, now)).toBe('first');
  });

  it('returns first when current time is between first and second call', () => {
    const now = new Date('2026-04-28T18:30:00Z');
    const first = new Date('2026-04-28T18:00:00Z');
    const second = new Date('2026-04-28T19:00:00Z');
    expect(pickConvocation(first, second, now)).toBe('first');
  });

  it('returns second when current time is past secondCall', () => {
    const now = new Date('2026-04-28T19:30:00Z');
    const first = new Date('2026-04-28T18:00:00Z');
    const second = new Date('2026-04-28T19:00:00Z');
    expect(pickConvocation(first, second, now)).toBe('second');
  });

  it('falls back to first when call times are missing', () => {
    expect(pickConvocation(null, null)).toBe('first');
  });
});

describe('isResolutionApproved', () => {
  const TOTAL = 1000;

  describe('ordinaria', () => {
    it('approves when majority of votes and at least half millesimi', () => {
      expect(isResolutionApproved('ordinaria', 500, 100, TOTAL)).toBe(true);
    });

    it('rejects when votes against win even if millesimi reached', () => {
      expect(isResolutionApproved('ordinaria', 500, 501, TOTAL)).toBe(false);
    });

    it('rejects when millesimi below half', () => {
      expect(isResolutionApproved('ordinaria', 499, 0, TOTAL)).toBe(false);
    });
  });

  describe('qualificata', () => {
    it('approves with half millesimi regardless of votes against', () => {
      expect(isResolutionApproved('qualificata', 500, 499, TOTAL)).toBe(true);
    });

    it('rejects below half millesimi', () => {
      expect(isResolutionApproved('qualificata', 499, 0, TOTAL)).toBe(false);
    });
  });

  describe('speciale', () => {
    it('approves at two thirds millesimi', () => {
      expect(isResolutionApproved('speciale', 667, 0, TOTAL)).toBe(true);
    });

    it('rejects just below two thirds', () => {
      expect(isResolutionApproved('speciale', 666, 0, TOTAL)).toBe(false);
    });
  });

  describe('unanime', () => {
    it('approves only when all millesimi vote in favor', () => {
      expect(isResolutionApproved('unanime', 1000, 0, TOTAL)).toBe(true);
    });

    it('rejects when even one millesimo is missing', () => {
      expect(isResolutionApproved('unanime', 999, 1, TOTAL)).toBe(false);
    });
  });
});
