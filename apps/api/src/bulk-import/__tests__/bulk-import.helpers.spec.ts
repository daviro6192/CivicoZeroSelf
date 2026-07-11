import { parseHeadersAndSamples, buildBulkImportMessages, parseBulkImportResult } from '../bulk-import.helpers';

describe('ai-bulk-import.helpers', () => {
  describe('parseHeadersAndSamples', () => {
    it('extracts headers and up to 5 sample rows from csv text', () => {
      const text = `Nome,Cognome,Email
Mario,Rossi,mario@example.com
Luigi,Verdi,luigi@example.com
Anna,Bianchi,anna@example.com`;
      const result = parseHeadersAndSamples(text);
      expect(result.headers).toEqual(['Nome', 'Cognome', 'Email']);
      expect(result.sampleRows).toHaveLength(3);
      expect(result.sampleRows[0]).toEqual({
        Nome: 'Mario',
        Cognome: 'Rossi',
        Email: 'mario@example.com',
      });
    });

    it('handles quoted fields with commas', () => {
      const text = `"Full Name",Email
"Rossi, Mario",mario@x.com`;
      const result = parseHeadersAndSamples(text);
      expect(result.headers).toEqual(['Full Name', 'Email']);
      expect(result.sampleRows[0]?.['Full Name']).toBe('Rossi, Mario');
    });

    it('caps sample rows at 5', () => {
      const lines = ['col'];
      for (let i = 0; i < 20; i += 1) {
        lines.push(`val${String(i)}`);
      }
      const result = parseHeadersAndSamples(lines.join('\n'));
      expect(result.sampleRows).toHaveLength(5);
    });

    it('returns empty when text is empty', () => {
      const result = parseHeadersAndSamples('');
      expect(result.headers).toEqual([]);
      expect(result.sampleRows).toEqual([]);
    });
  });

  describe('buildBulkImportMessages', () => {
    it('produces system + user messages with content embedded', () => {
      const messages = buildBulkImportMessages('headers: [a, b]', { systemPrompt: 's', userPromptInstruction: 'u' });
      expect(messages).toHaveLength(2);
      const [system, user] = messages;
      expect(system?.role).toBe('system');
      expect(system?.content).toBe('s');
      expect(user?.role).toBe('user');
      expect(user?.content).toContain('headers: [a, b]');
      expect(user?.content).toContain('u');
    });
  });

  describe('parseBulkImportResult', () => {
    it('parses valid JSON', () => {
      const out = parseBulkImportResult('{"columnMapping":{"firstName":"Nome"},"confidence":0.92}');
      expect(out).toEqual({ columnMapping: { firstName: 'Nome' }, confidence: 0.92 });
    });

    it('strips markdown code fence', () => {
      const out = parseBulkImportResult('```json\n{"columnMapping":{"email":"Mail"},"confidence":0.5}\n```');
      expect(out?.columnMapping).toEqual({ email: 'Mail' });
    });

    it('drops unknown fields from columnMapping', () => {
      const out = parseBulkImportResult('{"columnMapping":{"firstName":"Nome","fooBar":"X"},"confidence":1}');
      expect(out?.columnMapping).toEqual({ firstName: 'Nome' });
    });

    it('returns null for invalid json', () => {
      expect(parseBulkImportResult('not json at all')).toBeNull();
    });

    it('returns null when columnMapping missing', () => {
      expect(parseBulkImportResult('{"foo":1}')).toBeNull();
    });

    it('clamps confidence to [0,1]', () => {
      const out = parseBulkImportResult('{"columnMapping":{"firstName":"a"},"confidence":3.5}');
      expect(out?.confidence).toBe(1);
    });
  });
});
