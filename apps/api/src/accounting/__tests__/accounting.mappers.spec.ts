import { mapAccountToResponse, mapEntryToResponse } from '../accounting.mappers';

const MOCK_ACCOUNT = {
  id: 'a1',
  code: '5.01',
  name: 'Energia elettrica',
  type: 'expense' as const,
  parentId: 'a0',
  buildingId: 'b1',
  notaIntegrativa: { text: 'dettaglio consumi' },
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  _count: { children: 0, journalLines: 3 },
};

const MOCK_ENTRY = {
  id: 'e1',
  date: new Date('2026-03-15'),
  description: 'Fattura pulizie marzo',
  buildingId: 'b1',
  fiscalYear: 2026,
  sourceType: 'manual' as const,
  sourceId: null,
  lockedAt: null,
  reversalOfId: null,
  reversedBy: null,
  createdAt: new Date('2026-03-15T10:00:00Z'),
  lines: [
    {
      id: 'l1',
      journalEntryId: 'e1',
      accountId: 'a1',
      debit: 250,
      credit: 0,
      account: { code: '5.10', name: 'Pulizie' },
    },
    {
      id: 'l2',
      journalEntryId: 'e1',
      accountId: 'a2',
      debit: 0,
      credit: 250,
      account: { code: '1.02', name: 'Banca c/c' },
    },
  ],
};

describe('accounting mappers', () => {
  it('maps account with counts and nota text', () => {
    const dto = mapAccountToResponse(MOCK_ACCOUNT as never);
    expect(dto.id).toBe('a1');
    expect(dto.code).toBe('5.01');
    expect(dto.type).toBe('expense');
    expect(dto.parentId).toBe('a0');
    expect(dto.notaIntegrativa).toBe('dettaglio consumi');
    expect(dto.childrenCount).toBe(0);
    expect(dto.linesCount).toBe(3);
  });

  it('maps account without nota integrativa', () => {
    const dto = mapAccountToResponse({ ...MOCK_ACCOUNT, notaIntegrativa: null } as never);
    expect(dto.notaIntegrativa).toBeUndefined();
  });

  it('maps entry with lines, totals and date-only value date', () => {
    const dto = mapEntryToResponse(MOCK_ENTRY as never);
    expect(dto.id).toBe('e1');
    expect(dto.date).toBe('2026-03-15');
    expect(dto.lines).toHaveLength(2);
    expect(dto.lines[0]?.accountCode).toBe('5.10');
    expect(dto.totalDebit).toBe(250);
    expect(dto.totalCredit).toBe(250);
    expect(dto.lockedAt).toBeUndefined();
    expect(dto.reversedById).toBeUndefined();
  });

  it('maps reversal linkage on both sides', () => {
    const dto = mapEntryToResponse({
      ...MOCK_ENTRY,
      reversalOfId: 'e0',
      reversedBy: { id: 'e2' },
    } as never);
    expect(dto.reversalOfId).toBe('e0');
    expect(dto.reversedById).toBe('e2');
  });
});
