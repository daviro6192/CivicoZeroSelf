import { mapMovementToResponse } from '../bank-movements.mappers';

const MOCK_MOVEMENT = {
  id: 'm1',
  date: new Date('2026-06-15'),
  amount: 525 as never,
  sign: 'entrata' as const,
  description: 'Bonifico rata Q2',
  counterpart: 'Rossi Mario',
  iban: 'IT60X0542811101000000123456',
  reconciled: false,
  importBatch: 'batch1',
  fileName: 'estratto.csv',
  fingerprint: 'fp1',
  studioId: 'st1',
  buildingId: 'b1',
  building: { name: 'Aurora' },
  createdAt: new Date('2026-06-20T10:00:00Z'),
};

describe('bank movements mappers', () => {
  it('maps a routed movement', () => {
    const dto = mapMovementToResponse(MOCK_MOVEMENT as never);
    expect(dto).toMatchObject({
      id: 'm1',
      date: '2026-06-15',
      amount: 525,
      sign: 'entrata',
      buildingId: 'b1',
      buildingName: 'Aurora',
      counterpart: 'Rossi Mario',
      reconciled: false,
      fileName: 'estratto.csv',
    });
  });

  it('maps an unassigned movement without building', () => {
    const dto = mapMovementToResponse({ ...MOCK_MOVEMENT, buildingId: null, building: null } as never);
    expect(dto.buildingId).toBeNull();
    expect(dto.buildingName).toBeUndefined();
  });
});
