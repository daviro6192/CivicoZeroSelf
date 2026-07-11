'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Plus, Download, Trash2, HardHat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiDownload } from '@/lib/api-client';
import type { BuildingWorkResponseDto, WorkDeductionsResponseDto } from '@civicozero/shared/dto/finance';
import { fmtEUR, DeductionRows, PaymentDialog } from './detrazioni-views';
import { CreateWorkDialog } from './detrazioni-work-dialog';

function useWorks(buildingId: string): {
  works: BuildingWorkResponseDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [works, setWorks] = useState<BuildingWorkResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setWorks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setWorks(await api<BuildingWorkResponseDto[]>(`/building-works?buildingId=${buildingId}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { works, loading, reload };
}

function WorkCard({
  work,
  onAddPayment,
  onDelete,
  version,
}: {
  work: BuildingWorkResponseDto;
  onAddPayment: () => void;
  onDelete: () => void;
  version: number;
}): ReactElement {
  const [report, setReport] = useState<WorkDeductionsResponseDto | null>(null);

  useEffect(() => {
    api<WorkDeductionsResponseDto>(`/building-works/${work.id}/deductions`)
      .then(setReport)
      .catch(() => {});
  }, [work.id, version]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="min-w-0 truncate">
            {work.description} · {work.fiscalYear}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            Bonifici parlanti {fmtEUR(work.amountPaid)} · aliquota {work.aliquota}%
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {report ? <DeductionRows report={report} /> : <Loader2 className="h-4 w-4 animate-spin" />}
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" onClick={onAddPayment}>
            <Plus className="mr-2 h-4 w-4" />
            Versamento
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void apiDownload(`/building-works/${work.id}/export`, `detrazioni-${String(work.fiscalYear)}.txt`)
            }
          >
            <Download className="mr-2 h-4 w-4" />
            Esporta .txt
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label="Elimina"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function DetrazioniSection({ buildingId }: { buildingId: string }): ReactElement {
  const { works, loading, reload } = useWorks(buildingId);
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentWorkId, setPaymentWorkId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const handleDelete = async (workId: string): Promise<void> => {
    try {
      await api(`/building-works/${workId}`, { method: 'DELETE' });
      toast.success('Lavoro eliminato');
      await reload();
    } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            setCreateOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nuovo lavoro
        </Button>
      </div>
      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && works.length === 0 && (
        <EmptyState
          icon={HardHat}
          title="Nessun lavoro detraibile"
          description="Registra i lavori straordinari pagati con bonifico parlante per calcolare le detrazioni dei condomini."
        />
      )}
      {!loading &&
        works.map((work) => (
          <WorkCard
            key={work.id}
            work={work}
            version={version}
            onAddPayment={() => {
              setPaymentWorkId(work.id);
            }}
            onDelete={() => void handleDelete(work.id)}
          />
        ))}
      <CreateWorkDialog
        open={createOpen}
        buildingId={buildingId}
        onClose={() => {
          setCreateOpen(false);
        }}
        onCreated={() => void reload()}
      />
      <PaymentDialog
        workId={paymentWorkId}
        buildingId={buildingId}
        onClose={() => {
          setPaymentWorkId(null);
        }}
        onSaved={() => {
          setVersion((v) => v + 1);
        }}
      />
    </div>
  );
}
