import { toNum, mapToResponse, mapAgendaItem, mapParticipant, mapResolution } from '../assemblies.mappers';

describe('toNum', () => {
  it('extracts number from Decimal-like object', () => {
    expect(toNum({ toNumber: () => 42.5 })).toBe(42.5);
  });
  it('handles plain numbers', () => {
    expect(toNum(100)).toBe(100);
  });
  it('defaults null to 0', () => {
    expect(toNum(null)).toBe(0);
  });
});

describe('mapAgendaItem', () => {
  it('maps fields correctly', () => {
    const dto = mapAgendaItem({
      id: 'ai1',
      assemblyId: 'a1',
      title: 'Punto 1',
      description: 'Desc',
      order: 1,
      documentId: null,
    });
    expect(dto.id).toBe('ai1');
    expect(dto.title).toBe('Punto 1');
    expect(dto.documentId).toBeUndefined();
  });
});

describe('mapParticipant', () => {
  it('maps delegation', () => {
    const dto = mapParticipant({
      id: 'p1',
      assemblyId: 'a1',
      condominoId: 'c1',
      millesimi: 500,
      present: false,
      delegateToId: 'c2',
      rsvpStatus: 'confirmed',
      condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
    });
    expect(dto.delegation).toBe('c2');
    expect(dto.condominoName).toBe('Mario Rossi');
  });
});

describe('mapResolution', () => {
  it('maps fields with majority type', () => {
    const dto = mapResolution({
      id: 'r1',
      assemblyId: 'a1',
      title: 'Delibera',
      description: null,
      majorityType: 'ordinaria',
      approved: true,
      votesFor: 600,
      votesAgainst: 100,
    });
    expect(dto.majorityType).toBe('ordinaria');
    expect(dto.approved).toBe(true);
  });
});

describe('mapToResponse', () => {
  it('produces full response dto', () => {
    const dto = mapToResponse({
      id: 'a1',
      title: 'Test',
      type: 'ordinaria',
      status: 'bozza',
      date: new Date('2026-01-01'),
      time: '18:00',
      endTime: '20:00',
      location: 'Sala',
      firstCall: null,
      secondCall: null,
      convocation: null,
      convocationDate: null,
      heldDate: null,
      minutesSentAt: null,
      totalMillesimi: 1000,
      presentMillesimi: 0,
      quorumRequired: 0,
      quorumReached: false,
      presidentId: null,
      secretaryId: null,
      annualReportId: null,
      buildingId: 'b1',
      createdAt: new Date('2026-01-01'),
      building: { name: 'Aurora', studioId: 'st1' },
      agendaItems: [],
      participants: [],
      resolutions: [],
    });
    expect(dto.id).toBe('a1');
    expect(dto.buildingName).toBe('Aurora');
    expect(dto.type).toBe('ordinaria');
    expect(dto.agendaItems).toEqual([]);
  });

  it('resolves delegation name from sibling participants', () => {
    const dto = mapToResponse({
      id: 'a1',
      title: 'Test',
      type: 'ordinaria',
      status: 'in_corso',
      date: new Date('2026-01-01'),
      time: '18:00',
      endTime: null,
      location: 'Sala',
      firstCall: null,
      secondCall: null,
      convocation: null,
      convocationDate: null,
      heldDate: null,
      minutesSentAt: null,
      totalMillesimi: 1000,
      presentMillesimi: 0,
      quorumRequired: 0,
      quorumReached: false,
      presidentId: null,
      secretaryId: null,
      annualReportId: null,
      buildingId: 'b1',
      createdAt: new Date('2026-01-01'),
      building: { name: 'Aurora', studioId: 'st1' },
      participants: [
        {
          id: 'p1',
          assemblyId: 'a1',
          condominoId: 'c1',
          millesimi: 500,
          present: true,
          delegateToId: null,
          rsvpStatus: 'confirmed',
          condomino: { user: { firstName: 'Anna', lastName: 'Verdi' } },
        },
        {
          id: 'p2',
          assemblyId: 'a1',
          condominoId: 'c2',
          millesimi: 300,
          present: false,
          delegateToId: 'c1',
          rsvpStatus: 'no_response',
          condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
        },
      ],
    });
    expect(dto.participants?.[1]?.delegation).toBe('c1');
    expect(dto.participants?.[1]?.delegationName).toBe('Anna Verdi');
    expect(dto.participants?.[0]?.delegationName).toBeUndefined();
  });
});
