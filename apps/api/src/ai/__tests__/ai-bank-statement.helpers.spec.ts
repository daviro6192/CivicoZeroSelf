import { buildBankStatementMessages, parseBankStatementResult } from '../ai-bank-statement.helpers';

const CFG = { systemPrompt: 'sys', userPromptInstruction: 'usr-end' };

describe('ai-bank-statement.helpers', () => {
  describe('buildBankStatementMessages', () => {
    it('produces system + user messages with content embedded', () => {
      const messages = buildBankStatementMessages('15/03/2026 BONIFICO 850,00', ['Rate', 'Pulizie'], CFG);
      expect(messages).toHaveLength(2);
      const [system, user] = messages;
      expect(system?.role).toBe('system');
      expect(system?.content).toBe('sys');
      expect(user?.role).toBe('user');
      expect(user?.content).toContain('15/03/2026 BONIFICO 850,00');
      expect(user?.content).toContain('Rate, Pulizie');
      expect(user?.content).toContain('usr-end');
    });

    it('handles empty known categories', () => {
      const messages = buildBankStatementMessages('foo', [], CFG);
      expect(messages[1]?.content).toContain('Nessuna categoria storica');
    });
  });

  describe('parseBankStatementResult', () => {
    it('parses valid JSON with single item', () => {
      const json = JSON.stringify({
        items: [
          {
            date: '2026-03-15',
            description: 'Bonifico rata Q1',
            amount: 850.0,
            type: 'entrata',
            category: 'Rate Condominiali',
            confidenceParse: 0.95,
            confidenceCategory: 0.88,
          },
        ],
        truncated: false,
      });
      const out = parseBankStatementResult(json);
      expect(out?.items).toHaveLength(1);
      expect(out?.items[0]?.date).toBe('2026-03-15');
      expect(out?.items[0]?.amount).toBe(850.0);
      expect(out?.truncated).toBe(false);
      expect(out?.overallConfidence).toBeCloseTo(0.95, 5);
    });

    it('strips markdown code fence', () => {
      const out = parseBankStatementResult(
        '```json\n{"items":[{"date":"2026-01-02","description":"x","amount":-10,"type":"uscita","category":"c","confidenceParse":0.5,"confidenceCategory":0.5}],"truncated":false}\n```',
      );
      expect(out?.items).toHaveLength(1);
    });

    it('drops invalid items but keeps valid ones', () => {
      const json = JSON.stringify({
        items: [
          {
            date: '2026-03-15',
            description: 'ok',
            amount: 100,
            type: 'entrata',
            category: 'cat',
            confidenceParse: 0.9,
            confidenceCategory: 0.9,
          },
          { date: 'invalid-date', description: 'no', amount: 50, type: 'entrata', category: 'cat' },
          { date: '2026-03-16', description: '', amount: 10, type: 'entrata', category: 'cat' },
          { date: '2026-03-17', description: 'no type', amount: 10, type: 'foo', category: 'cat' },
        ],
        truncated: false,
      });
      const out = parseBankStatementResult(json);
      expect(out?.items).toHaveLength(1);
      expect(out?.items[0]?.description).toBe('ok');
    });

    it('clamps confidence to [0,1]', () => {
      const json = JSON.stringify({
        items: [
          {
            date: '2026-03-15',
            description: 'x',
            amount: 1,
            type: 'entrata',
            category: 'c',
            confidenceParse: 5,
            confidenceCategory: -1,
          },
        ],
        truncated: false,
      });
      const out = parseBankStatementResult(json);
      expect(out?.items[0]?.confidenceParse).toBe(1);
      expect(out?.items[0]?.confidenceCategory).toBe(0);
    });

    it('returns truncated true when AI signals incomplete output', () => {
      const json = JSON.stringify({ items: [], truncated: true });
      const out = parseBankStatementResult(json);
      expect(out?.truncated).toBe(true);
      expect(out?.overallConfidence).toBe(0);
    });

    it('returns null when items field missing', () => {
      expect(parseBankStatementResult('{"foo":1}')).toBeNull();
    });

    it('returns null for invalid json', () => {
      expect(parseBankStatementResult('not json at all')).toBeNull();
    });

    it('computes overallConfidence as mean of parse confidences', () => {
      const json = JSON.stringify({
        items: [
          {
            date: '2026-03-15',
            description: 'a',
            amount: 1,
            type: 'entrata',
            category: 'c',
            confidenceParse: 0.6,
            confidenceCategory: 0.5,
          },
          {
            date: '2026-03-16',
            description: 'b',
            amount: 2,
            type: 'entrata',
            category: 'c',
            confidenceParse: 1.0,
            confidenceCategory: 0.5,
          },
        ],
        truncated: false,
      });
      const out = parseBankStatementResult(json);
      expect(out?.overallConfidence).toBeCloseTo(0.8, 5);
    });
  });
});
