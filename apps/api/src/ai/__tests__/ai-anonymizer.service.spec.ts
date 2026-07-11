import { AiAnonymizerService } from '../ai-anonymizer.service';

describe('AiAnonymizerService', () => {
  const service = new AiAnonymizerService();

  describe('anonymize', () => {
    it('replaces an italian fiscal code', () => {
      const { text, map } = service.anonymize('Il signor RSSMRA85M01H501Z ha pagato.');
      expect(text).toBe('Il signor [CF_1] ha pagato.');
      expect(map.get('[CF_1]')).toBe('RSSMRA85M01H501Z');
    });

    it('matches lowercase fiscal codes', () => {
      const { text } = service.anonymize('cf: rssmra85m01h501z');
      expect(text).toBe('cf: [CF_1]');
    });

    it('replaces an iban', () => {
      const { text, map } = service.anonymize('IBAN IT60X0542811101000000123456 ok');
      expect(text).toBe('IBAN [IBAN_1] ok');
      expect(map.get('[IBAN_1]')).toBe('IT60X0542811101000000123456');
    });

    it('replaces an email address', () => {
      const { text } = service.anonymize('Contattare luca.bianchi@example.org subito');
      expect(text).toBe('Contattare [EMAIL_1] subito');
    });

    it('replaces italian phone numbers in common formats', () => {
      const { text: t1 } = service.anonymize('Tel +39 333 1234567');
      expect(t1).toMatch(/\[PHONE_1\]$/);

      const { text: t2 } = service.anonymize('Tel 333-123-4567');
      expect(t2).toMatch(/\[PHONE_1\]$/);

      const { text: t3 } = service.anonymize('fisso 02 1234567');
      expect(t3).toMatch(/\[PHONE_1\]$/);
    });

    it('uses the same placeholder for repeated occurrences (idempotent)', () => {
      const { text } = service.anonymize('CF RSSMRA85M01H501Z e ancora RSSMRA85M01H501Z');
      expect(text).toBe('CF [CF_1] e ancora [CF_1]');
    });

    it('replaces names from the deny list (case-insensitive, word boundary)', () => {
      const { text, map } = service.anonymize('Mario Rossi e mario rossi non Mariolino', {
        denyList: ['Mario Rossi'],
      });
      expect(text).toBe('[NAME_1] e [NAME_1] non Mariolino');
      expect(map.get('[NAME_1]')).toBe('Mario Rossi');
    });

    it('does not touch neutral text', () => {
      const input = 'Verbale assemblea del 12 marzo 2026 con approvazione bilancio.';
      const { text, map } = service.anonymize(input);
      expect(text).toBe(input);
      expect(map.size).toBe(0);
    });

    it('returns a map that contains every placeholder used', () => {
      const { text, map } = service.anonymize('CF RSSMRA85M01H501Z mail user@x.it tel 333 1234567', {
        denyList: ['Tizio'],
      });
      expect(text).toContain('[CF_1]');
      expect(text).toContain('[EMAIL_1]');
      expect(text).toContain('[PHONE_1]');
      expect(map.size).toBe(3);
    });
  });

  describe('deanonymize', () => {
    it('restores the original values', () => {
      const { text, map } = service.anonymize('CF RSSMRA85M01H501Z di Mario Rossi (mr@x.it)', {
        denyList: ['Mario Rossi'],
      });
      const restored = service.deanonymize(text, map);
      expect(restored).toBe('CF RSSMRA85M01H501Z di Mario Rossi (mr@x.it)');
    });

    it('leaves placeholders that are not in the map untouched', () => {
      const { map } = service.anonymize('CF RSSMRA85M01H501Z');
      const restored = service.deanonymize('Foo [UNKNOWN_1] bar [CF_1]', map);
      expect(restored).toBe('Foo [UNKNOWN_1] bar RSSMRA85M01H501Z');
    });
  });
});
