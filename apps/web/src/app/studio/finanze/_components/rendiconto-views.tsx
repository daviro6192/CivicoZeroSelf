'use client';

import { type ReactElement } from 'react';
import { Loader2, FileBarChart, Wallet, TrendingDown, TrendingUp, Plus, Check, Trash2, Download } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { apiDownload } from '@/lib/api-client';
import { CategoriesTab, BudgetCompareTab, DistributionTab, NotesTab } from './rendiconto-tabs';
import type { AnnualReportResponseDto, ExpenseDistributionDto } from '@civicozero/shared/dto/finance';

const fmt = (a: number): string =>
  new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(a);

const STATUS_MAP: Record<string, string> = { draft: 'bozza', approved: 'attiva' };
const reportStatusLabel = (s: string): string => STATUS_MAP[s] ?? s;

export function ReportSummary({ report }: { report: AnnualReportResponseDto }): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <StatCard icon={TrendingUp} label="Entrate" value={fmt(report.totalIncome)} />
      <StatCard icon={TrendingDown} label="Uscite" value={fmt(report.totalExpenses)} />
      <StatCard icon={Wallet} label="Saldo" value={fmt(report.balance)} />
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground mb-2">Stato</p>
          <StatusBadge status={reportStatusLabel(report.status)} />
        </CardContent>
      </Card>
    </div>
  );
}

export function EmptyState({
  year,
  onGenerate,
  generating,
  disabled,
}: {
  year: string;
  onGenerate: () => void;
  generating: boolean;
  disabled: boolean;
}): ReactElement {
  return (
    <Card>
      <CardContent className="py-12 flex flex-col items-center gap-4">
        <FileBarChart className="h-12 w-12 text-muted-foreground" />
        <div className="text-center">
          <p className="font-medium">Nessuno snapshot annuale per il {year}</p>
          <p className="text-sm text-muted-foreground mt-1">
            Lo snapshot e&apos; il documento ufficiale generato dopo l&apos;approvazione in assemblea. I bilanci in
            lavorazione sono nel tab <strong>Bilanci</strong>.
          </p>
        </div>
        <Button onClick={onGenerate} disabled={generating || disabled}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          Genera rendiconto
        </Button>
      </CardContent>
    </Card>
  );
}

export function DraftActions(props: {
  onApprove: () => void;
  onDelete: () => void;
  onExportPdf: () => void;
}): ReactElement {
  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={props.onExportPdf}>
        <Download className="h-4 w-4 mr-2" />
        PDF
      </Button>
      <Button variant="outline" onClick={props.onApprove}>
        <Check className="h-4 w-4 mr-2" />
        Approva
      </Button>
      <Button variant="outline" onClick={props.onDelete}>
        <Trash2 className="h-4 w-4 mr-2" />
        Elimina
      </Button>
    </div>
  );
}

export function LoadedReport({
  report,
  distribution,
  onSaveNotes,
}: {
  report: AnnualReportResponseDto;
  distribution: ExpenseDistributionDto[];
  onSaveNotes: (n: string) => Promise<void>;
}): ReactElement {
  const downloadPdf = (): void => {
    void apiDownload(`/annual-reports/${report.id}/pdf`, `rendiconto_${String(report.year)}.pdf`).catch(() => {});
  };
  return (
    <>
      <ReportSummary report={report} />
      {report.status === 'approved' && (
        <div className="flex justify-end mb-4">
          <Button variant="outline" size="sm" onClick={downloadPdf}>
            <Download className="h-4 w-4 mr-2" />
            Esporta PDF
          </Button>
        </div>
      )}
      <Tabs defaultValue="riepilogo">
        <TabsList className="mb-4">
          <TabsTrigger value="riepilogo">Riepilogo spese</TabsTrigger>
          <TabsTrigger value="distribuzione">Distribuzione millesimi</TabsTrigger>
          <TabsTrigger value="confronto">Confronto preventivo</TabsTrigger>
          <TabsTrigger value="note">Note esplicative</TabsTrigger>
        </TabsList>
        <TabsContent value="riepilogo">
          <CategoriesTab report={report} />
        </TabsContent>
        <TabsContent value="distribuzione">
          <DistributionTab rows={distribution} />
        </TabsContent>
        <TabsContent value="confronto">
          <BudgetCompareTab report={report} />
        </TabsContent>
        <TabsContent value="note">
          <NotesTab report={report} onSave={onSaveNotes} />
        </TabsContent>
      </Tabs>
    </>
  );
}
