import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import {
  Document,
  Page,
  Text,
  View,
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
}

export interface AnnualReportData {
  year: number;
  status: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  explanatoryNotes?: string;
  expenseCategories: { category: string; amount: number }[];
  budgetComparison?: {
    lines: { category: string; budgeted: number; actual: number; difference: number }[];
    totalBudgeted: number;
    totalActual: number;
    totalDifference: number;
  };
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

function CategoriesSection({ items }: { items: { category: string; amount: number }[] }): ReactElement | null {
  if (items.length === 0) {
    return null;
  }
  const total = items.reduce((s, c) => s + c.amount, 0);
  return (
    <PdfSection title="Categorie di Spesa">
      <PdfTable
        columns={[
          { label: 'Categoria', width: 70 },
          { label: 'Importo', width: 30, align: 'right' },
        ]}
        rows={items.map((c) => [c.category, fmt(c.amount)])}
        total={['Totale', fmt(total)]}
      />
    </PdfSection>
  );
}

function ComparisonSection({ comparison }: { comparison: AnnualReportData['budgetComparison'] }): ReactElement | null {
  if (!comparison) {
    return null;
  }
  return (
    <PdfSection title="Confronto Preventivo vs Consuntivo">
      <PdfTable
        columns={[
          { label: 'Categoria', width: 40 },
          { label: 'Preventivo', width: 20, align: 'right' },
          { label: 'Consuntivo', width: 20, align: 'right' },
          { label: 'Differenza', width: 20, align: 'right' },
        ]}
        rows={comparison.lines.map((l) => [l.category, fmt(l.budgeted), fmt(l.actual), fmt(l.difference)])}
        total={['Totale', fmt(comparison.totalBudgeted), fmt(comparison.totalActual), fmt(comparison.totalDifference)]}
      />
    </PdfSection>
  );
}

export function AnnualReportPdfDocument({
  building,
  report,
  studioName,
}: {
  building: BuildingData;
  report: AnnualReportData;
  studioName: string;
}): ReactElement {
  const statusLabel = report.status === 'approved' ? 'Approvato' : 'Bozza';
  const generated = formatDate(new Date().toISOString());

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title="Rendiconto Annuale"
          subtitle={`${building.name} — ${building.address}, ${building.cap} ${building.city}`}
          metaLabel={`Anno ${String(report.year)}`}
          metaValue={statusLabel}
        />
        <PdfSection title="Riepilogo Finanziario">
          <PdfKeyValue label="Totale Entrate" value={fmt(report.totalIncome)} />
          <PdfKeyValue label="Totale Uscite" value={fmt(report.totalExpenses)} />
          <PdfKeyValue label="Saldo" value={fmt(report.balance)} bold />
        </PdfSection>
        <CategoriesSection items={report.expenseCategories} />
        <ComparisonSection comparison={report.budgetComparison} />
        {report.explanatoryNotes && (
          <PdfSection title="Nota Sintetica Esplicativa (art. 1130-bis c.c.)">
            <PdfNotes>{report.explanatoryNotes}</PdfNotes>
          </PdfSection>
        )}
        <PdfFooter
          left={`Generato il ${generated} — ${studioName}`}
          right={report.status === 'approved' ? 'Approvato in assemblea' : undefined}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 18,
            right: 0,
            left: 0,
            alignItems: 'center',
            fontSize: 8,
            color: '#64748B',
          }}
          fixed
        >
          <Text render={({ pageNumber, totalPages }) => `${String(pageNumber)} / ${String(totalPages)}`} />
        </View>
      </Page>
    </Document>
  );
}
