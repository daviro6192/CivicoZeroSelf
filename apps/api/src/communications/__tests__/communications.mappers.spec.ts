jest.mock('@civicozero/shared', () => ({
  CommunicationResponseDto: class {},
  CommunicationRecipientDto: class {},
}));

import { mapToResponse, CommunicationRecord } from '../communications.mappers';

function makeRecord(overrides: Partial<CommunicationRecord> = {}): CommunicationRecord {
  return {
    id: 'c1',
    subject: 'Avviso lavori',
    body: '<p>Testo</p>',
    status: 'sent',
    buildingId: 'b1',
    sentDate: new Date('2026-04-01T10:00:00Z'),
    attachmentIds: ['a1'],
    createdAt: new Date('2026-03-28'),
    updatedAt: new Date('2026-03-28'),
    building: { name: 'Aurora', studioId: 'st1' },
    recipients: [
      {
        id: 'r1',
        condominoId: 'cond1',
        status: 'sent',
        condomino: { user: { id: 'u1', firstName: 'Mario', lastName: 'Rossi', email: 'mario@test.it' } },
      },
    ],
    ...overrides,
  };
}

describe('communications.mappers', () => {
  describe('mapToResponse', () => {
    it('maps all fields correctly', () => {
      const result = mapToResponse(makeRecord());
      expect(result.id).toBe('c1');
      expect(result.subject).toBe('Avviso lavori');
      expect(result.body).toBe('<p>Testo</p>');
      expect(result.status).toBe('sent');
      expect(result.buildingId).toBe('b1');
      expect(result.buildingName).toBe('Aurora');
      expect(result.recipientCount).toBe(1);
      expect(result.attachmentIds).toEqual(['a1']);
      expect(result.sentDate).toBe('2026-04-01T10:00:00.000Z');
      expect(result.createdAt).toBeDefined();
    });

    it('maps recipients', () => {
      const result = mapToResponse(makeRecord());
      expect(result.recipients).toHaveLength(1);
      const recipient = result.recipients?.[0];
      expect(recipient?.condominoId).toBe('cond1');
      expect(recipient?.condominoName).toBe('Mario Rossi');
      expect(recipient?.status).toBe('sent');
    });

    it('handles missing sentDate', () => {
      const result = mapToResponse(makeRecord({ sentDate: null }));
      expect(result.sentDate).toBeUndefined();
    });

    it('handles missing building', () => {
      const result = mapToResponse(makeRecord({ building: null }));
      expect(result.buildingName).toBe('');
    });

    it('handles missing recipients', () => {
      const result = mapToResponse(makeRecord({ recipients: undefined }));
      expect(result.recipientCount).toBe(0);
      expect(result.recipients).toBeUndefined();
    });
  });
});
