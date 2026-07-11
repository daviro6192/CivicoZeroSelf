import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import {
  Document,
  Page,
  styles,
  PdfHeader,
  PdfSection,
  PdfKeyValue,
  PdfTable,
  PdfFooter,
  PdfNotes,
} from './components';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
  cf?: string | null;
}

export interface F24PdfLine {
  codiceTributo: string;
  referenceMonth: number;
  referenceYear: number;
  amount: number;
}

export interface F24PdfData {
  dueDate: string; // yyyy-mm-dd
  totalAmount: number;
  lines: F24PdfLine[];
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function rateazione(month: number): string {
  return `00${String(month).padStart(2, '0')}`;
}

// Simplified F24 layout (sezione Erario only): a printable fac-simile of the
// official AdE form, to be checked before the actual telematic payment.
export function F24PdfDocument({
  building,
  data,
  studioName,
}: {
  building: BuildingData;
  data: F24PdfData;
  studioName: string;
}): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title="Modello F24 — Delega di pagamento"
          subtitle={`${building.name} — ${building.address}, ${building.cap} ${building.city}`}
          metaLabel="Scadenza"
          metaValue={formatDate(data.dueDate)}
        />
        <PdfSection title="Contribuente">
          <PdfKeyValue label="Denominazione" value={building.name} />
          <PdfKeyValue label="Codice fiscale" value={building.cf ?? 'DA INTEGRARE'} bold />
        </PdfSection>
        <PdfSection title="Sezione Erario — Ritenute alla fonte">
          <PdfTable
            columns={[
              { label: 'Codice tributo', width: 25 },
              { label: 'Rateazione / mese rif.', width: 25 },
              { label: 'Anno di riferimento', width: 25 },
              { label: 'Importi a debito', width: 25, align: 'right' },
            ]}
            rows={data.lines.map((line) => [
              line.codiceTributo,
              rateazione(line.referenceMonth),
              String(line.referenceYear),
              fmt(line.amount),
            ])}
            total={['', '', 'Saldo (A - B)', fmt(data.totalAmount)]}
          />
        </PdfSection>
        <PdfSection title="Avvertenze">
          <PdfNotes>
            Fac-simile generato automaticamente dalle ritenute registrate in contabilita. Verificare i dati con il
            proprio intermediario prima del versamento telematico.
          </PdfNotes>
        </PdfSection>
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())} — ${studioName}`} />
      </Page>
    </Document>
  );
}
