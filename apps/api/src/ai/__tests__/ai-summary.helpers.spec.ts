import { buildSummaryMessages, serializeSummaryPayload, isSummaryOperation } from '../ai-summary.helpers';

describe('ai-summary.helpers', () => {
  describe('isSummaryOperation', () => {
    it('returns true for balance_summary and preventivo_summary', () => {
      expect(isSummaryOperation('balance_summary')).toBe(true);
      expect(isSummaryOperation('preventivo_summary')).toBe(true);
    });

    it('returns false for other operations', () => {
      expect(isSummaryOperation('document_analysis')).toBe(false);
      expect(isSummaryOperation('bank_parsing')).toBe(false);
    });
  });

  describe('buildSummaryMessages', () => {
    const cfg = { systemPrompt: 's', userPromptInstruction: 'u' };
    it('uses consuntivo wording for balance_summary', () => {
      const messages = buildSummaryMessages('balance_summary', '{"total":1000}', cfg);
      expect(messages).toHaveLength(2);
      const [system, user] = messages;
      expect(system?.role).toBe('system');
      expect(system?.content).toBe('s');
      expect(user?.role).toBe('user');
      expect(user?.content).toContain('consuntivo');
      expect(user?.content).toContain('{"total":1000}');
      expect(user?.content).toContain('u');
    });

    it('uses preventivo wording for preventivo_summary', () => {
      const messages = buildSummaryMessages('preventivo_summary', '{"total":2000}', cfg);
      const user = messages[1];
      expect(user?.content).toContain('preventivo');
      expect(user?.content).toContain('{"total":2000}');
    });
  });

  describe('serializeSummaryPayload', () => {
    it('removes balanceSheetId from serialized output', () => {
      const out = serializeSummaryPayload({ balanceSheetId: 'abc', year: 2025, total: 100 });
      expect(out).not.toContain('balanceSheetId');
      expect(out).toContain('"year": 2025');
      expect(out).toContain('"total": 100');
    });

    it('returns valid JSON', () => {
      const out = serializeSummaryPayload({ year: 2025, total: 100 });
      expect(() => JSON.parse(out)).not.toThrow();
    });
  });
});
