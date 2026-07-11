import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import { Document, Page, styles, PdfHeader, PdfSection, PdfKeyValue, PdfFooter, PdfNotes } from './components';

export interface IncomeLetterData {
  year: number;
  buildingName: string;
  buildingCf: string;
  condominoName: string;
  condominoCf: string;
  unitNumber: string;
  millesimi: number;
  totalIncome: number;
  quota: number;
  taxable: boolean;
  threshold: number;
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

// Certification letter of the condomino share of the income produced by the
// common parts (rents, antennas...), split by millesimi, to be reported in
// the personal tax return when above the exemption threshold.
export function IncomeLetterPdfDocument({
  data,
  studioName,
}: {
  data: IncomeLetterData;
  studioName: string;
}): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title={`Certificazione redditi parti comuni ${String(data.year)}`}
          subtitle="Quota di competenza dei redditi prodotti dalle parti comuni condominiali"
          metaLabel="Anno d'imposta"
          metaValue={String(data.year)}
        />
        <PdfSection title="Condominio">
          <PdfKeyValue label="Denominazione" value={data.buildingName} />
          <PdfKeyValue label="Codice fiscale" value={data.buildingCf || 'DA INTEGRARE'} />
        </PdfSection>
        <PdfSection title="Condomino">
          <PdfKeyValue label="Nominativo" value={data.condominoName} />
          {data.condominoCf ? <PdfKeyValue label="Codice fiscale" value={data.condominoCf} /> : null}
          <PdfKeyValue label="Unita immobiliare" value={data.unitNumber} />
        </PdfSection>
        <PdfSection title="Dati">
          <PdfKeyValue label="Redditi complessivi delle parti comuni" value={fmt(data.totalIncome)} />
          <PdfKeyValue label="Millesimi di proprieta" value={String(data.millesimi)} />
          <PdfKeyValue label="Quota di competenza" value={fmt(data.quota)} bold />
        </PdfSection>
        <PdfSection title="Avvertenze">
          <PdfNotes>
            {data.taxable
              ? `La quota di competenza supera la soglia di ${fmt(data.threshold)} e concorre alla formazione del reddito imponibile: va riportata nella dichiarazione dei redditi.`
              : `La quota di competenza non supera la soglia di ${fmt(data.threshold)} e non concorre alla formazione del reddito imponibile (art. 70 TUIR).`}
          </PdfNotes>
        </PdfSection>
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())} — ${studioName}`} />
      </Page>
    </Document>
  );
}
