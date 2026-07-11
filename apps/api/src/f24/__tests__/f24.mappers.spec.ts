import { mapF24ToResponse } from '../f24.mappers';

const MOCK_F24 = {
  id: 'f1',
  buildingId: 'b1',
  dueDate: new Date(Date.UTC(2026, 7, 16)),
  state: 'to_download',
  totalAmount: 240,
  paidAt: null,
  tracciato: 'RECORD',
  pdfDocumentId: 'doc1',
  createdAt: new Date('2026-07-03T10:00:00Z'),
  building: { name: 'QA Olimpo' },
  lines: [
    { codiceTributo: '1040', referenceMonth: 7, referenceYear: 2026, amount: 40 },
    { codiceTributo: '1020', referenceMonth: 6, referenceYear: 2026, amount: 200 },
  ],
  _count: { withholdingDebts: 2 },
};

describe('mapF24ToResponse', () => {
  it('maps decimals, dates and sorts lines by period and codice', () => {
    const dto = mapF24ToResponse(MOCK_F24);
    expect(dto.dueDate).toBe('2026-08-16');
    expect(dto.totalAmount).toBe(240);
    expect(dto.hasTracciato).toBe(true);
    expect(dto.pdfDocumentId).toBe('doc1');
    expect(dto.debtsCount).toBe(2);
    expect(dto.lines.map((line) => line.codiceTributo)).toEqual(['1020', '1040']);
  });

  it('handles missing optional fields', () => {
    const dto = mapF24ToResponse({ ...MOCK_F24, tracciato: null, pdfDocumentId: null, paidAt: null });
    expect(dto.hasTracciato).toBe(false);
    expect(dto.pdfDocumentId).toBeUndefined();
    expect(dto.paidAt).toBeUndefined();
  });
});
