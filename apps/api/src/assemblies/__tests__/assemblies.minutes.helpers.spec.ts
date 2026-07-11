import {
  computeMinutesProtocol,
  mapMinutesAgenda,
  mapMinutesParticipants,
  mapMinutesResolutions,
} from '../assemblies.minutes.helpers';

describe('mapMinutesAgenda', () => {
  it('maps agenda items and defaults addedDuringSession', () => {
    const out = mapMinutesAgenda([{ order: 1, title: 'A', description: null, discussion: 'd' }] as never);
    expect(out).toEqual([{ order: 1, title: 'A', description: undefined, discussion: 'd', addedDuringSession: false }]);
  });
});

describe('mapMinutesParticipants', () => {
  it('builds full name and resolves delegation', () => {
    const names = new Map([['c2', 'Anna Verdi']]);
    const out = mapMinutesParticipants(
      [
        {
          condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
          millesimi: 100,
          present: true,
          delegateToId: null,
        },
        {
          condomino: { user: { firstName: 'Luca', lastName: 'Bianchi' } },
          millesimi: 50,
          present: false,
          delegateToId: 'c2',
        },
      ] as never,
      names,
    );
    expect(out[0]).toEqual({ name: 'Mario Rossi', millesimi: 100, present: true, delegation: undefined });
    expect(out[1]?.delegation).toBe('Anna Verdi');
  });
});

describe('mapMinutesResolutions', () => {
  it('maps resolution numbers and outcome', () => {
    const out = mapMinutesResolutions([
      { title: 'T', approved: true, votesFor: 700, votesAgainst: 0, majorityType: 'ordinaria', description: null },
    ] as never);
    expect(out[0]).toEqual({
      title: 'T',
      approved: true,
      votesFor: 700,
      votesAgainst: 0,
      majorityType: 'ordinaria',
      description: undefined,
    });
  });
});

describe('computeMinutesProtocol', () => {
  it('returns undefined when the minutes were not sent', async () => {
    const prisma = { client: { assembly: { count: jest.fn() } } } as never;
    const out = await computeMinutesProtocol(prisma, { minutesSentAt: null, building: { studioId: 's1' } } as never);
    expect(out).toBeUndefined();
  });

  it('returns the position within the studio year as the protocol number', async () => {
    const count = jest.fn(() => Promise.resolve(3));
    const prisma = { client: { assembly: { count } } } as never;
    const sentAt = new Date('2026-05-10T10:00:00Z');
    const out = await computeMinutesProtocol(prisma, { minutesSentAt: sentAt, building: { studioId: 's1' } } as never);
    expect(out).toEqual({ number: 3, year: 2026 });
    expect(count).toHaveBeenCalledTimes(1);
  });
});
