'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { ComboSelect } from '@/components/ui/combo-select';
import { AiBalanceSummaryTrigger } from '@/components/shared/ai-balance-summary-trigger';
import { BalanceSheetExportButton } from '@/components/shared/balance-sheet-export-button';
import { useBalanceSheetId } from '@/hooks/use-balance-sheet-id';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { api, apiDownload } from '@/lib/api-client';
import { toast } from 'sonner';
import type { AnnualReportResponseDto, ExpenseDistributionDto } from '@civicozero/shared/dto/finance';
import { ApproveReportDialog } from './rendiconto-approve-dialog';
import { EmptyState, LoadedReport, DraftActions } from './rendiconto-views';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function useAnnualReport(
  buildingId: string,
  year: number,
): {
  report: AnnualReportResponseDto | null;
  distribution: ExpenseDistributionDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [report, setReport] = useState<AnnualReportResponseDto | null>(null);
  const [distribution, setDistribution] = useState<ExpenseDistributionDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!buildingId) {
      setReport(null);
      setDistribution([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await api<PaginatedResponse<AnnualReportResponseDto>>(
        `/annual-reports?buildingId=${buildingId}&year=${String(year)}&limit=1`,
      );
      const first = list.data[0];
      if (!first) {
        setReport(null);
        setDistribution([]);
      } else {
        const [detail, dist] = await Promise.all([
          api<AnnualReportResponseDto>(`/annual-reports/${first.id}`),
          api<ExpenseDistributionDto[]>(`/annual-reports/${first.id}/distribution`).catch(() => []),
        ]);
        setReport(detail);
        setDistribution(dist);
      }
    } catch {
      setReport(null);
      setDistribution([]);
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void load();
  }, [load]);

  return { report, distribution, loading, reload: load };
}

interface BodyProps {
  loading: boolean;
  report: AnnualReportResponseDto | null;
  distribution: ExpenseDistributionDto[];
  year: string;
  onGenerate: () => void;
  generating: boolean;
  disabled: boolean;
  onSaveNotes: (n: string) => Promise<void>;
}

function Body(props: BodyProps): ReactElement {
  if (props.loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!props.report) {
    return (
      <EmptyState
        year={props.year}
        onGenerate={props.onGenerate}
        generating={props.generating}
        disabled={props.disabled}
      />
    );
  }
  return <LoadedReport report={props.report} distribution={props.distribution} onSaveNotes={props.onSaveNotes} />;
}

function useReportMutations(
  selectedBuilding: string,
  year: string,
  report: AnnualReportResponseDto | null,
  reload: () => Promise<void>,
): {
  generating: boolean;
  generate: () => Promise<void>;
  saveNotes: (n: string) => Promise<void>;
  remove: () => Promise<void>;
} {
  const [generating, setGenerating] = useState(false);

  const generate = async (): Promise<void> => {
    setGenerating(true);
    try {
      await api('/annual-reports/generate', {
        method: 'POST',
        body: JSON.stringify({ buildingId: selectedBuilding, year: parseInt(year, 10) }),
      });
      toast.success('Rendiconto generato');
      await reload();
    } catch {
    } finally {
      setGenerating(false);
    }
  };

  const saveNotes = async (notes: string): Promise<void> => {
    if (!report) {
      return;
    }
    try {
      await api(`/annual-reports/${report.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ explanatoryNotes: notes }),
      });
      toast.success('Note aggiornate');
      await reload();
    } catch {}
  };

  const remove = async (): Promise<void> => {
    if (!report) {
      return;
    }
    try {
      await api(`/annual-reports/${report.id}`, { method: 'DELETE' });
      toast.success('Rendiconto eliminato');
      await reload();
    } catch {}
  };

  return { generating, generate, saveNotes, remove };
}

interface RendicontoTabProps {
  selectedBuilding: string;
}

export function RendicontoTab({ selectedBuilding }: RendicontoTabProps): ReactElement {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear - 1));
  const { report, distribution, loading, reload } = useAnnualReport(selectedBuilding, parseInt(year, 10));
  const balanceSheetId = useBalanceSheetId(selectedBuilding, parseInt(year, 10), 'consuntivo');
  const [approveOpen, setApproveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { generating, generate, saveNotes, remove } = useReportMutations(selectedBuilding, year, report, reload);

  const yearOptions = Array.from({ length: 5 }, (_, i) => {
    const y = currentYear - i;
    return { value: String(y), label: String(y) };
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <ComboSelect label="Anno" value={year} onChange={setYear} options={yearOptions} className="w-32" />
        <div className="flex items-end gap-2">
          <BalanceSheetExportButton balanceSheetId={balanceSheetId} buildingId={selectedBuilding} />
          {report ? (
            <AiBalanceSummaryTrigger buildingId={selectedBuilding} balanceSheetId={balanceSheetId} kind="consuntivo" />
          ) : null}
          {report && report.status === 'draft' && (
            <DraftActions
              onApprove={() => {
                setApproveOpen(true);
              }}
              onDelete={() => {
                setDeleteOpen(true);
              }}
              onExportPdf={() => {
                void apiDownload(`/annual-reports/${report.id}/pdf`, `rendiconto_${year}.pdf`).catch(() => {});
              }}
            />
          )}
        </div>
      </div>

      <Body
        loading={loading}
        report={report}
        distribution={distribution}
        year={year}
        onGenerate={() => void generate()}
        generating={generating}
        disabled={!selectedBuilding}
        onSaveNotes={saveNotes}
      />

      <ApproveReportDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        reportId={report?.id}
        buildingId={selectedBuilding}
        onApproved={() => {
          void reload();
        }}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminare il rendiconto?</AlertDialogTitle>
            <AlertDialogDescription>Questa azione non può essere annullata.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setDeleteOpen(false);
                void remove();
              }}
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
