import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import { Document, Page, styles, PdfHeader, PdfSection, PdfTable, PdfFooter, PdfNotes } from './components';

export interface QuadroAcPdfBuilding {
  buildingName: string;
  rows: { supplierName: string; fiscalId: string; total: number }[];
}

export interface QuadroAcPdfData {
  year: number;
  threshold: number;
  buildings: QuadroAcPdfBuilding[];
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

// Studio-global quadro AC report: reportable suppliers per condominio.
export function QuadroAcPdfDocument({ data, studioName }: { data: QuadroAcPdfData; studioName: string }): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title={`Quadro AC ${String(data.year)}`}
          subtitle="Fornitori di beni e servizi da comunicare (acquisti annui oltre soglia)"
          metaLabel="Soglia"
          metaValue={fmt(data.threshold)}
        />
        {data.buildings.map((building) => (
          <PdfSection key={building.buildingName} title={building.buildingName}>
            <PdfTable
              columns={[
                { label: 'Fornitore', width: 45 },
                { label: 'CF / P.IVA', width: 30 },
                { label: 'Totale annuo', width: 25, align: 'right' },
              ]}
              rows={building.rows.map((row) => [row.supplierName, row.fiscalId, fmt(row.total)])}
            />
          </PdfSection>
        ))}
        <PdfSection title="Note">
          <PdfNotes>
            Esclusi i contratti di somministrazione di energia elettrica, gas e acqua e i fornitori soggetti a ritenuta
            (certificati con CU e 770). Da verificare prima della trasmissione della dichiarazione.
          </PdfNotes>
        </PdfSection>
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())} — ${studioName}`} />
      </Page>
    </Document>
  );
}
