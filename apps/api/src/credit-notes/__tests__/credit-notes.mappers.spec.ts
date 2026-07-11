import { mapToResponse, CreditNoteWithRelations } from '../credit-notes.mappers';

const baseNote: CreditNoteWithRelations = {
  id: 'cn1',
  amount: 150 as never,
  description: 'rimborso',
  type: 'refund',
  unitId: 'u1',
  buildingId: 'b1',
  rateId: null,
  transactionId: 'tx1',
  voidedAt: null,
  createdAt: new Date('2026-04-01T10:00:00Z'),
  unit: { number: '1A' },
} as never;

describe('credit-notes mappers', () => {
  it('maps decimals to numbers', () => {
    const dto = mapToResponse(baseNote);
    expect(dto.amount).toBe(150);
  });

  it('exposes unit number', () => {
    const dto = mapToResponse(baseNote);
    expect(dto.unitNumber).toBe('1A');
  });

  it('maps null rateId to undefined', () => {
    const dto = mapToResponse(baseNote);
    expect(dto.rateId).toBeUndefined();
  });

  it('serializes voidedAt when set', () => {
    const dto = mapToResponse({ ...baseNote, voidedAt: new Date('2026-04-05T12:00:00Z') });
    expect(dto.voidedAt).toBe('2026-04-05T12:00:00.000Z');
  });
});
