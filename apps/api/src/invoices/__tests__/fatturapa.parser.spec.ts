import { BadRequestException } from '@nestjs/common';
import { parseFatturaPA } from '../fatturapa.parser';

function buildXml({
  supplier = `
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>01234567890</IdCodice></IdFiscaleIVA>
        <CodiceFiscale>01234567890</CodiceFiscale>
        <Anagrafica><Denominazione>Pulizie Splendide Srl</Denominazione></Anagrafica>
      </DatiAnagrafici>
    </CedentePrestatore>`,
  bodies = `
    <FatturaElettronicaBody>
      <DatiGenerali>
        <DatiGeneraliDocumento>
          <TipoDocumento>TD01</TipoDocumento>
          <Numero>42/2026</Numero>
          <Data>2026-06-15</Data>
          <ImportoTotaleDocumento>1220.00</ImportoTotaleDocumento>
        </DatiGeneraliDocumento>
      </DatiGenerali>
      <DatiBeniServizi>
        <DatiRiepilogo>
          <AliquotaIVA>22.00</AliquotaIVA>
          <ImponibileImporto>1000.00</ImponibileImporto>
          <Imposta>220.00</Imposta>
        </DatiRiepilogo>
      </DatiBeniServizi>
    </FatturaElettronicaBody>`,
} = {}): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2">
  <FatturaElettronicaHeader>${supplier}</FatturaElettronicaHeader>
  ${bodies}
</p:FatturaElettronica>`;
}

describe('parseFatturaPA', () => {
  it('extracts supplier identity and document data', () => {
    const result = parseFatturaPA(buildXml());
    expect(result.supplier).toEqual({
      piva: '01234567890',
      codiceFiscale: '01234567890',
      name: 'Pulizie Splendide Srl',
    });
    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]).toMatchObject({
      number: '42/2026',
      issueDate: '2026-06-15',
      totalAmount: 1220,
      imponibile: 1000,
      iva: 220,
      aliquotaIva: 22,
    });
  });

  it('handles namespace prefixes on every element', () => {
    const xml = buildXml().replace(/<(\/?)(FatturaElettronicaHeader|FatturaElettronicaBody)/g, '<$1ns2:$2');
    const result = parseFatturaPA(xml.replace(/ns2:FatturaElettronicaHeader>/g, 'ns2:FatturaElettronicaHeader>'));
    expect(result.documents).toHaveLength(1);
  });

  it('parses withholding data when present', () => {
    const bodies = `
    <FatturaElettronicaBody>
      <DatiGenerali>
        <DatiGeneraliDocumento>
          <Numero>7</Numero>
          <Data>2026-03-01</Data>
          <DatiRitenuta>
            <TipoRitenuta>RT02</TipoRitenuta>
            <ImportoRitenuta>200.00</ImportoRitenuta>
            <AliquotaRitenuta>20.00</AliquotaRitenuta>
          </DatiRitenuta>
          <ImportoTotaleDocumento>1220.00</ImportoTotaleDocumento>
        </DatiGeneraliDocumento>
      </DatiGenerali>
      <DatiBeniServizi>
        <DatiRiepilogo>
          <AliquotaIVA>22.00</AliquotaIVA>
          <ImponibileImporto>1000.00</ImponibileImporto>
          <Imposta>220.00</Imposta>
        </DatiRiepilogo>
      </DatiBeniServizi>
    </FatturaElettronicaBody>`;
    const result = parseFatturaPA(buildXml({ bodies }));
    expect(result.documents[0]).toMatchObject({ ritenutaAmount: 200, ritenutaAliquota: 20 });
  });

  it('sums multiple VAT summaries and picks the aliquota of the main one', () => {
    const bodies = `
    <FatturaElettronicaBody>
      <DatiGenerali>
        <DatiGeneraliDocumento><Numero>9</Numero><Data>2026-02-10</Data></DatiGeneraliDocumento>
      </DatiGenerali>
      <DatiBeniServizi>
        <DatiRiepilogo><AliquotaIVA>10.00</AliquotaIVA><ImponibileImporto>500.00</ImponibileImporto><Imposta>50.00</Imposta></DatiRiepilogo>
        <DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>1000.00</ImponibileImporto><Imposta>220.00</Imposta></DatiRiepilogo>
      </DatiBeniServizi>
    </FatturaElettronicaBody>`;
    const result = parseFatturaPA(buildXml({ bodies }));
    expect(result.documents[0]).toMatchObject({
      imponibile: 1500,
      iva: 270,
      aliquotaIva: 22,
      totalAmount: 1770,
    });
  });

  it('returns one document per body (invoice lot)', () => {
    const secondBody = `
    <FatturaElettronicaBody>
      <DatiGenerali>
        <DatiGeneraliDocumento><Numero>43/2026</Numero><Data>2026-06-16</Data><ImportoTotaleDocumento>610.00</ImportoTotaleDocumento></DatiGeneraliDocumento>
      </DatiGenerali>
      <DatiBeniServizi>
        <DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>500.00</ImponibileImporto><Imposta>110.00</Imposta></DatiRiepilogo>
      </DatiBeniServizi>
    </FatturaElettronicaBody>`;
    const xml = buildXml();
    const withTwo = xml.replace('</p:FatturaElettronica>', `${secondBody}</p:FatturaElettronica>`);
    const result = parseFatturaPA(withTwo);
    expect(result.documents.map((d) => d.number)).toEqual(['42/2026', '43/2026']);
  });

  it('supports natural person suppliers (Nome + Cognome)', () => {
    const supplier = `
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>09876543210</IdCodice></IdFiscaleIVA>
        <Anagrafica><Nome>Mario</Nome><Cognome>Verdi</Cognome></Anagrafica>
      </DatiAnagrafici>
    </CedentePrestatore>`;
    const result = parseFatturaPA(buildXml({ supplier }));
    expect(result.supplier.name).toBe('Mario Verdi');
    expect(result.supplier.piva).toBe('09876543210');
  });

  it('computes the total from imponibile plus iva when missing', () => {
    const bodies = `
    <FatturaElettronicaBody>
      <DatiGenerali>
        <DatiGeneraliDocumento><Numero>11</Numero><Data>2026-01-20</Data></DatiGeneraliDocumento>
      </DatiGenerali>
      <DatiBeniServizi>
        <DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>100.00</ImponibileImporto><Imposta>22.00</Imposta></DatiRiepilogo>
      </DatiBeniServizi>
    </FatturaElettronicaBody>`;
    const result = parseFatturaPA(buildXml({ bodies }));
    expect(result.documents[0]?.totalAmount).toBe(122);
  });

  it('rejects xml that is not a FatturaPA', () => {
    expect(() => parseFatturaPA('<html><body>ciao</body></html>')).toThrow(BadRequestException);
    expect(() => parseFatturaPA('not xml at all')).toThrow(BadRequestException);
  });

  it('rejects documents without number or date', () => {
    const bodies = `
    <FatturaElettronicaBody>
      <DatiGenerali><DatiGeneraliDocumento><Numero>5</Numero></DatiGeneraliDocumento></DatiGenerali>
    </FatturaElettronicaBody>`;
    expect(() => parseFatturaPA(buildXml({ bodies }))).toThrow('FATTURAPA_MISSING_DOCUMENT_DATA');
  });

  it('rejects suppliers without any fiscal id', () => {
    const supplier = `
    <CedentePrestatore>
      <DatiAnagrafici>
        <Anagrafica><Denominazione>Senza Identita Srl</Denominazione></Anagrafica>
      </DatiAnagrafici>
    </CedentePrestatore>`;
    expect(() => parseFatturaPA(buildXml({ supplier }))).toThrow('FATTURAPA_MISSING_SUPPLIER');
  });
});
