import { BadRequestException } from '@nestjs/common';
import {
  MIN_NOTICE_DAYS,
  assertMinimumNotice,
  computeMinAssemblyDate,
  toVotingParticipants,
  hasApprovedBudgetResolution,
} from '../assemblies.helpers';
import { AssemblyRecord } from '../assemblies.mappers';

describe('assertMinimumNotice', () => {
  it('throws when date is less than 5 days away', () => {
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    expect(() => assertMinimumNotice(soon)).toThrow(BadRequestException);
  });

  it('does not throw when date is more than 5 days away', () => {
    const far = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    expect(() => assertMinimumNotice(far)).not.toThrow();
  });
});

describe('computeMinAssemblyDate', () => {
  it('returns today plus MIN_NOTICE_DAYS at midnight', () => {
    const now = new Date('2026-04-28T10:30:00.000Z');
    const min = computeMinAssemblyDate(now);
    const expected = new Date(now.getTime() + MIN_NOTICE_DAYS * 24 * 60 * 60 * 1000);
    expected.setHours(0, 0, 0, 0);
    expect(min.getTime()).toBe(expected.getTime());
  });

  it('strips time component to midnight', () => {
    const now = new Date('2026-04-28T23:59:59.999Z');
    const min = computeMinAssemblyDate(now);
    expect(min.getHours()).toBe(0);
    expect(min.getMinutes()).toBe(0);
    expect(min.getSeconds()).toBe(0);
    expect(min.getMilliseconds()).toBe(0);
  });
});

describe('toVotingParticipants', () => {
  it('converts assembly participants to voting format', () => {
    const assembly = {
      participants: [
        { id: 'p1', condominoId: 'c1', millesimi: 500, present: true, delegateToId: null },
        { id: 'p2', condominoId: 'c2', millesimi: { toNumber: () => 300 }, present: false, delegateToId: 'c1' },
      ],
    } as unknown as AssemblyRecord;
    const result = toVotingParticipants(assembly);
    expect(result).toEqual([
      { id: 'p1', condominoId: 'c1', millesimi: 500, present: true, delegateToId: null },
      { id: 'p2', condominoId: 'c2', millesimi: 300, present: false, delegateToId: 'c1' },
    ]);
  });

  it('returns empty for assembly without participants', () => {
    expect(toVotingParticipants({} as AssemblyRecord)).toEqual([]);
  });
});

describe('hasApprovedBudgetResolution', () => {
  it('returns true when at least one approved resolution', () => {
    const assembly = { resolutions: [{ approved: false }, { approved: true }] } as unknown as AssemblyRecord;
    expect(hasApprovedBudgetResolution(assembly)).toBe(true);
  });

  it('returns false when no approved resolutions', () => {
    const assembly = { resolutions: [{ approved: false }] } as unknown as AssemblyRecord;
    expect(hasApprovedBudgetResolution(assembly)).toBe(false);
  });

  it('returns false when no resolutions', () => {
    expect(hasApprovedBudgetResolution({} as AssemblyRecord)).toBe(false);
  });
});
