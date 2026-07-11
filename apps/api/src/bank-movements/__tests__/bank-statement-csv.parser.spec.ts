import { parseCsvStatement, splitCsvLine } from '../bank-statement-csv.parser';

const CSV_SINGLE_AMOUNT = `Estratto conto - Conto IT60X0542811101000000123456
Intestatario: Condominio Aurora

Data valuta;Descrizione;Importo
15/06/2026;Bonifico rata Q2 Rossi;525,00
16/06/2026;"Pagamento fattura 42/2026; pulizie";-1.220,00
17/06/2026;Canone conto;-5,50`;

const CSV_DARE_AVERE = `Data contabile,Causale,Dare,Avere
2026-06-15,Incasso rata,,"525.00"
2026-06-16,Fattura pulizie,"1220.00",`;

// Intesa Sanpaolo "lista movimenti" style: preamble rows, single signed amount.
const CSV_INTESA = `Lista Movimenti
Conto;IT60X0542811101000000123456
Intestato a;Condominio Aurora
Da data;01/06/2026;A data;30/06/2026

Data;Operazione;Dettagli;Contabilizzazione;Categoria;Valuta;Importo
15/06/2026;Bonifico;Rata Q2, scala A;15/06/2026;Entrate;Euro;525,00
18/06/2026;Pagamento;Fornitore pulizie;18/06/2026;Uscite;Euro;-1.220,00`;

// UniCredit style: two date columns, currency-suffixed amount header.
const CSV_UNICREDIT = `Data Registrazione;Data Valuta;Descrizione;Importo (EUR);Divisa
16/06/2026;16/06/2026;ADDEBITO SEPA UTENZE;-89,50;EUR
17/06/2026;17/06/2026;ACCREDITO BONIFICO;1.000,00;EUR`;

// BPER style: separate entrate/uscite columns.
const CSV_BPER = `Data contabile;Data valuta;Descrizione operazione;Uscite;Entrate
15/06/2026;15/06/2026;Giroconto rata;;525,00
16/06/2026;16/06/2026;Canone gestione;5,50;`;

describe('splitCsvLine', () => {
  it('honors quoted separators', () => {
    expect(splitCsvLine('a;"b;c";d', ';')).toEqual(['a', 'b;c', 'd']);
  });
});

describe('parseCsvStatement', () => {
  it('parses a single-amount statement with signs and extracts the iban', () => {
    const result = parseCsvStatement(CSV_SINGLE_AMOUNT);
    expect(result.iban).toBe('IT60X0542811101000000123456');
    expect(result.movements).toHaveLength(3);
    expect(result.movements[0]).toEqual({
      date: '2026-06-15',
      amount: 525,
      sign: 'entrata',
      description: 'Bonifico rata Q2 Rossi',
      counterpart: undefined,
    });
    expect(result.movements[1]).toMatchObject({
      amount: 1220,
      sign: 'uscita',
      description: 'Pagamento fattura 42/2026; pulizie',
    });
  });

  it('parses dare/avere columns', () => {
    const result = parseCsvStatement(CSV_DARE_AVERE);
    expect(result.movements).toEqual([
      {
        date: '2026-06-15',
        amount: 525,
        sign: 'entrata',
        description: 'Incasso rata',
        counterpart: undefined,
      },
      {
        date: '2026-06-16',
        amount: 1220,
        sign: 'uscita',
        description: 'Fattura pulizie',
        counterpart: undefined,
      },
    ]);
  });

  it('parses an intesa-style export skipping the preamble', () => {
    const result = parseCsvStatement(CSV_INTESA);
    expect(result.iban).toBe('IT60X0542811101000000123456');
    expect(result.movements).toHaveLength(2);
    expect(result.movements[0]).toMatchObject({ amount: 525, sign: 'entrata', description: 'Rata Q2, scala A' });
    expect(result.movements[1]).toMatchObject({ amount: 1220, sign: 'uscita' });
  });

  it('parses a unicredit-style export with a currency-suffixed amount header', () => {
    const result = parseCsvStatement(CSV_UNICREDIT);
    expect(result.movements).toHaveLength(2);
    expect(result.movements[0]).toMatchObject({ amount: 89.5, sign: 'uscita' });
    expect(result.movements[1]).toMatchObject({ amount: 1000, sign: 'entrata' });
  });

  it('parses a bper-style export with separate entrate/uscite columns', () => {
    const result = parseCsvStatement(CSV_BPER);
    expect(result.movements).toHaveLength(2);
    expect(result.movements[0]).toMatchObject({ amount: 525, sign: 'entrata' });
    expect(result.movements[1]).toMatchObject({ amount: 5.5, sign: 'uscita' });
  });

  it('reports skipped rows without failing', () => {
    const result = parseCsvStatement(`Data;Importo;Descrizione\n15/06/2026;100,00;ok\nriga rotta;;boh`);
    expect(result.movements).toHaveLength(1);
    expect(result.warnings).toContain('SKIPPED_ROWS:1');
  });

  it('warns when no header is recognizable', () => {
    const result = parseCsvStatement('solo testo\nsenza colonne');
    expect(result.movements).toHaveLength(0);
    expect(result.warnings).toContain('CSV_HEADER_NOT_FOUND');
  });

  it('reports a missing amount column', () => {
    const result = parseCsvStatement('Data valuta;Descrizione;Note\n15/06/2026;Bonifico;ok');
    expect(result.movements).toHaveLength(0);
    expect(result.warnings).toContain('AMOUNT_COLUMN_NOT_FOUND');
  });

  it('reports a missing date column', () => {
    const result = parseCsvStatement('Descrizione;Importo\nBonifico;100,00');
    expect(result.movements).toHaveLength(0);
    expect(result.warnings).toContain('DATE_COLUMN_NOT_FOUND');
  });

  it('keeps semicolon delimiting despite commas in descriptions', () => {
    const csv = 'Data;Descrizione;Importo\n15/06/2026;Bonifico, rata, scala A;525,00';
    const result = parseCsvStatement(csv);
    expect(result.movements).toHaveLength(1);
    expect(result.movements[0]).toMatchObject({ amount: 525, description: 'Bonifico, rata, scala A' });
  });
});
