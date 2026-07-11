'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Plus, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { CommonPropertyResponseDto, ImuSummaryResponseDto } from '@civicozero/shared/dto/finance';
import { fiscalYearOptions } from './cu-section';
import { PropertyRow, InstallmentCard, UnitSharesTable } from './imu-views';
import { PropertyDialog } from './imu-dialog';

function useImuSummary(
  buildingId: string,
  year: string,
): { summary: ImuSummaryResponseDto | null; loading: boolean; reload: () => Promise<void> } {
  const [summary, setSummary] = useState<ImuSummaryResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setSummary(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setSummary(await api<ImuSummaryResponseDto>(`/imu/summary?buildingId=${buildingId}&year=${year}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId, year]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { summary, loading, reload };
}

function useImuActions(
  buildingId: string,
  year: string,
  reload: () => Promise<void>,
): {
  working: boolean;
  generateF24: (rata: 'acconto' | 'saldo') => Promise<void>;
  remove: (id: string) => Promise<void>;
} {
  const [working, setWorking] = useState(false);

  const generateF24 = async (rata: 'acconto' | 'saldo'): Promise<void> => {
    setWorking(true);
    try {
      await api('/imu/f24', {
        method: 'POST',
        body: JSON.stringify({ buildingId, year: Number(year), rata }),
      });
      toast.success(`F24 ${rata} generato: lo trovi nella tab F24`);
    } catch {
    } finally {
      setWorking(false);
    }
  };

  const remove = async (id: string): Promise<void> => {
    try {
      await api(`/imu/common-properties/${id}`, { method: 'DELETE' });
      toast.success('Parte comune eliminata');
      await reload();
    } catch {}
  };

  return { working, generateF24, remove };
}

function ImuSummaryView({
  summary,
  working,
  onGenerate,
  onEdit,
  onDelete,
}: {
  summary: ImuSummaryResponseDto;
  working: boolean;
  onGenerate: (rata: 'acconto' | 'saldo') => void;
  onEdit: (property: CommonPropertyResponseDto) => void;
  onDelete: (id: string) => void;
}): ReactElement {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InstallmentCard
          title="Acconto IMU (16 giugno)"
          amount={summary.totalAcconto}
          dueDate={summary.accontoDueDate}
          working={working}
          onGenerate={() => {
            onGenerate('acconto');
          }}
        />
        <InstallmentCard
          title="Saldo IMU (16 dicembre)"
          amount={summary.totalSaldo}
          dueDate={summary.saldoDueDate}
          working={working}
          onGenerate={() => {
            onGenerate('saldo');
          }}
        />
      </div>
      <Card>
        <CardContent className="divide-y p-4">
          {summary.properties.map((property) => (
            <PropertyRow
              key={property.id}
              property={property}
              onEdit={() => {
                onEdit(property);
              }}
              onDelete={() => {
                onDelete(property.id);
              }}
            />
          ))}
        </CardContent>
      </Card>
      <UnitSharesTable shares={summary.unitShares} />
    </>
  );
}

export function ImuSection({ buildingId }: { buildingId: string }): ReactElement {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const { summary, loading, reload } = useImuSummary(buildingId, year);
  const { working, generateF24, remove } = useImuActions(buildingId, year, reload);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CommonPropertyResponseDto | null>(null);

  const openCreate = (): void => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[160px]">
          <ComboSelect label="Anno d'imposta" value={year} onChange={setYear} options={fiscalYearOptions()} />
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova parte comune
        </Button>
      </div>
      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && summary && summary.properties.length === 0 && (
        <EmptyState
          icon={Landmark}
          title="Nessuna parte comune censibile"
          description="Registra le parti comuni con rendita catastale (portineria, negozi, box) per calcolare l'IMU del condominio."
        />
      )}
      {!loading && summary && summary.properties.length > 0 && (
        <ImuSummaryView
          summary={summary}
          working={working}
          onGenerate={(rata) => void generateF24(rata)}
          onEdit={(property) => {
            setEditing(property);
            setDialogOpen(true);
          }}
          onDelete={(id) => void remove(id)}
        />
      )}
      <PropertyDialog
        open={dialogOpen}
        buildingId={buildingId}
        property={editing}
        onClose={() => {
          setDialogOpen(false);
        }}
        onSaved={() => void reload()}
      />
    </div>
  );
}
