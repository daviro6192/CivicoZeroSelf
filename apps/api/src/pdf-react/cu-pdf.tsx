import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import { Document, Page, styles, PdfHeader, PdfSection, PdfKeyValue, PdfFooter, PdfNotes } from './components';

export interface CuPdfData {
  year: number;
  buildingName: string;
  buildingCf: string;
  supplierName: string;
  supplierCf: string;
  supplierPiva: string;
  grossAmount: number;
  withholdingAmount: number;
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

// Simplified Certificazione Unica for the supplier: a printable summary of
// the compensation paid and the withholdings applied by the condominio.
export function CuPdfDocument({ data, studioName }: { data: CuPdfData; studioName: string }): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title={`Certificazione Unica ${String(data.year)}`}
          subtitle="Certificazione dei compensi corrisposti e delle ritenute operate"
          metaLabel="Anno d'imposta"
          metaValue={String(data.year)}
        />
        <PdfSection title="Sostituto d'imposta">
          <PdfKeyValue label="Denominazione" value={data.buildingName} />
          <PdfKeyValue label="Codice fiscale" value={data.buildingCf || 'DA INTEGRARE'} />
        </PdfSection>
        <PdfSection title="Percipiente">
          <PdfKeyValue label="Denominazione" value={data.supplierName} />
          {data.supplierCf ? <PdfKeyValue label="Codice fiscale" value={data.supplierCf} /> : null}
          {data.supplierPiva ? <PdfKeyValue label="Partita IVA" value={data.supplierPiva} /> : null}
        </PdfSection>
        <PdfSection title="Dati fiscali">
          <PdfKeyValue label="Compensi corrisposti (imponibile)" value={fmt(data.grossAmount)} />
          <PdfKeyValue label="Ritenute d'acconto operate" value={fmt(data.withholdingAmount)} bold />
        </PdfSection>
        <PdfSection title="Avvertenze">
          <PdfNotes>
            Prospetto generato automaticamente dalle ritenute registrate in contabilita. Da verificare con il proprio
            intermediario prima della trasmissione telematica della Certificazione Unica.
          </PdfNotes>
        </PdfSection>
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())} — ${studioName}`} />
      </Page>
    </Document>
  );
}
