import { parseEntityExtractionResult, buildEntityExtractionMessages } from '../ai-entity-extraction.helpers';

const cfg = { systemPrompt: 'sys', userPromptInstruction: 'usr' };

describe('parseEntityExtractionResult', () => {
  describe('invoice', () => {
    it('parses a clean invoice json', () => {
      const raw = JSON.stringify({
        number: 'INV-001',
        issueDate: '2026-03-01',
        dueDate: '2026-04-01',
        amount: 250.5,
        description: 'energia mese marzo',
        supplierName: 'Enel SpA',
        supplierVat: '12345678901',
        supplierTaxId: null,
        paymentMethod: 'bonifico',
        confidence: 0.92,
      });
      const result = parseEntityExtractionResult(raw, 'invoice');
      expect(result).not.toBeNull();
      expect(result?.entityType).toBe('invoice');
      if (result?.entityType === 'invoice') {
        expect(result.data.number).toBe('INV-001');
        expect(result.data.amount).toBe(250.5);
        expect(result.data.supplierName).toBe('Enel SpA');
        expect(result.data.confidence).toBe(0.92);
      }
    });

    it('strips json fence and parses', () => {
      const raw =
        '```json\n{"number":"X","issueDate":"2026-01-01","amount":100,"supplierName":"S","confidence":1}\n```';
      const result = parseEntityExtractionResult(raw, 'invoice');
      expect(result?.entityType).toBe('invoice');
      if (result?.entityType === 'invoice') {
        expect(result.data.number).toBe('X');
      }
    });

    it('extracts object from surrounding text', () => {
      const raw =
        'ecco il json:\n{"number":"Y","issueDate":"2026-01-01","amount":50,"supplierName":"S","confidence":0.5}\nfine';
      const result = parseEntityExtractionResult(raw, 'invoice');
      expect(result?.entityType).toBe('invoice');
    });

    it('returns null on completely invalid input', () => {
      const result = parseEntityExtractionResult('totally not json', 'invoice');
      expect(result).toBeNull();
    });

    it('clamps confidence to [0,1]', () => {
      const raw = JSON.stringify({
        number: 'X',
        issueDate: '2026-01-01',
        amount: 10,
        supplierName: 'S',
        confidence: 5,
      });
      const result = parseEntityExtractionResult(raw, 'invoice');
      if (result?.entityType === 'invoice') {
        expect(result.data.confidence).toBe(1);
      }
    });
  });

  describe('balance_sheet', () => {
    it('parses lines with filtering', () => {
      const raw = JSON.stringify({
        year: 2025,
        type: 'consuntivo',
        total: 1000,
        lines: [
          { category: 'energia_elettrica', amount: 400 },
          { category: '', amount: 50 },
          { category: 'gas', amount: 600, notes: 'mensile' },
        ],
        confidence: 0.8,
      });
      const result = parseEntityExtractionResult(raw, 'balance_sheet');
      expect(result?.entityType).toBe('balance_sheet');
      if (result?.entityType === 'balance_sheet') {
        expect(result.data.lines).toHaveLength(2);
        expect(result.data.type).toBe('consuntivo');
        expect(result.data.lines[1]?.notes).toBe('mensile');
      }
    });

    it('defaults type to preventivo if invalid', () => {
      const raw = JSON.stringify({ year: 2025, type: 'invalid', total: 0, lines: [], confidence: 0 });
      const result = parseEntityExtractionResult(raw, 'balance_sheet');
      if (result?.entityType === 'balance_sheet') {
        expect(result.data.type).toBe('preventivo');
      }
    });
  });

  describe('assembly', () => {
    it('parses assembly data', () => {
      const raw = JSON.stringify({
        title: 'Assemblea ordinaria',
        type: 'ordinaria',
        date: '2026-04-15',
        time: '18:30',
        location: 'Sala A',
        convocation: 'first',
        agendaItems: [{ title: 'approvazione bilancio' }, { title: '', description: 'skip' }],
        confidence: 0.9,
      });
      const result = parseEntityExtractionResult(raw, 'assembly');
      if (result?.entityType === 'assembly') {
        expect(result.data.title).toBe('Assemblea ordinaria');
        expect(result.data.convocation).toBe('first');
        expect(result.data.agendaItems).toHaveLength(1);
      }
    });

    it('defaults convocation to null when invalid', () => {
      const raw = JSON.stringify({
        title: 'X',
        type: 'straordinaria',
        date: '2026-01-01',
        time: '10:00',
        location: 'Y',
        convocation: 'third',
        agendaItems: [],
        confidence: 0,
      });
      const result = parseEntityExtractionResult(raw, 'assembly');
      if (result?.entityType === 'assembly') {
        expect(result.data.convocation).toBeNull();
        expect(result.data.type).toBe('straordinaria');
      }
    });
  });
});

describe('buildEntityExtractionMessages', () => {
  it('builds system + user message with schema in user prompt', () => {
    const msgs = buildEntityExtractionMessages('contenuto fattura', 'invoice', cfg);
    expect(msgs).toHaveLength(2);
    expect(msgs[0]?.role).toBe('system');
    expect(msgs[0]?.content).toBe('sys');
    expect(msgs[1]?.role).toBe('user');
    expect(typeof msgs[1]?.content).toBe('string');
    expect(msgs[1]?.content as string).toContain('fattura');
    expect(msgs[1]?.content as string).toContain('contenuto fattura');
  });

  it('uses balance label for balance_sheet', () => {
    const msgs = buildEntityExtractionMessages('x', 'balance_sheet', cfg);
    expect(msgs[1]?.content as string).toContain('bilancio');
  });

  it('uses assembly label for assembly', () => {
    const msgs = buildEntityExtractionMessages('x', 'assembly', cfg);
    expect(msgs[1]?.content as string).toContain('assemblea');
  });
});
