'use client';

import { type ReactElement, useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Landmark, Upload, Loader2, Scale } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { api } from '@/lib/api-client';
import type { BankMovementResponseDto } from '@civicozero/shared/dto/finance';
import { BancaImportDialog } from './banca-import-dialog';
import { MovementActions } from './banca-movement-edit-dialog';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface MovementFilters extends Record<string, string | boolean | undefined> {
  buildingId: string;
}

function useMovements(
  buildingId: string,
): ReturnType<typeof usePaginatedQuery<BankMovementResponseDto, MovementFilters>> {
  const q = usePaginatedQuery<BankMovementResponseDto, MovementFilters>({
    endpoint: '/bank-movements',
    initialFilters: { buildingId: buildingId || 'none' },
    errorMessage: 'Errore caricamento movimenti bancari',
  });
  const current = q.filters.buildingId;
  const setFilter = q.setFilter;
  useEffect(() => {
    const desired = buildingId || 'none';
    if (current !== desired) {
      setFilter('buildingId', desired);
    }
  }, [buildingId, current, setFilter]);
  return q;
}

export function MovementRow({
  movement,
  onChanged,
  readOnly,
}: {
  movement: BankMovementResponseDto;
  onChanged?: () => void;
  readOnly?: boolean;
}): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm">{movement.description}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(movement.date).toLocaleDateString('it-IT')}
          {movement.counterpart && ` · ${movement.counterpart}`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={`text-sm font-medium tabular-nums ${movement.sign === 'entrata' ? 'text-emerald-600' : 'text-destructive'}`}
        >
          {movement.sign === 'entrata' ? '+' : '-'}
          {fmt(movement.amount)}
        </span>
        <Badge variant={movement.reconciled ? 'default' : 'outline'}>
          {movement.reconciled ? 'Riconciliato' : 'Da riconciliare'}
        </Badge>
        {onChanged && !readOnly && <MovementActions movement={movement} onChanged={onChanged} />}
      </div>
    </div>
  );
}

export function BancaSection({
  buildingId,
  readOnly = false,
}: {
  buildingId: string;
  readOnly?: boolean;
}): ReactElement {
  const q = useMovements(buildingId);
  const [importOpen, setImportOpen] = useState(false);

  return (
    <div className="space-y-4">
      {!readOnly && (
        <div className="flex flex-wrap justify-end gap-2">
          <Link href={`/studio/finanze/riconciliazione?buildingId=${buildingId}`}>
            <Button size="sm" variant="outline">
              <Scale className="mr-2 h-4 w-4" />
              Riconcilia
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => {
              setImportOpen(true);
            }}
          >
            <Upload className="mr-2 h-4 w-4" />
            Importa estratti conto
          </Button>
        </div>
      )}
      <MovementsList loading={q.loading} movements={q.data} readOnly={readOnly} onChanged={() => void q.reload()} />
      {q.data.length > 0 && (
        <PaginationControls
          page={q.page}
          totalPages={q.totalPages}
          total={q.total}
          limit={q.limit}
          hasNext={q.hasNext}
          hasPrev={q.hasPrev}
          onPageChange={q.setPage}
        />
      )}
      {!readOnly && <UnassignedMovements onChanged={() => void q.reload()} />}
      <BancaImportDialog
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
        }}
        onImported={() => {
          void q.reload();
        }}
      />
    </div>
  );
}

function MovementsList({
  loading,
  movements,
  onChanged,
  readOnly,
}: {
  loading: boolean;
  movements: BankMovementResponseDto[];
  onChanged: () => void;
  readOnly?: boolean;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (movements.length === 0) {
    return (
      <EmptyState
        icon={Landmark}
        title="Nessun movimento bancario"
        description="Importa gli estratti conto dell'home banking: le righe vengono smistate sul condominio via IBAN."
      />
    );
  }
  return (
    <Card>
      <CardContent className="divide-y p-4">
        {movements.map((movement) => (
          <MovementRow key={movement.id} movement={movement} onChanged={onChanged} readOnly={readOnly} />
        ))}
      </CardContent>
    </Card>
  );
}

interface BuildingOption {
  id: string;
  name: string;
}

function UnassignedMovements({ onChanged }: { onChanged: () => void }): ReactElement | null {
  const [movements, setMovements] = useState<BankMovementResponseDto[]>([]);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<{ data: BankMovementResponseDto[] }>('/bank-movements?unassigned=true&limit=50')
      .then((r) => {
        setMovements(r.data);
      })
      .catch(() => {});
    api<{ data: BuildingOption[] }>('/buildings?limit=100')
      .then((r) => {
        setBuildings(r.data);
      })
      .catch(() => {});
  }, [version]);

  const assign = async (movementId: string, buildingId: string): Promise<void> => {
    if (!buildingId) {
      return;
    }
    try {
      await api(`/bank-movements/${movementId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ buildingId }),
      });
      toast.success('Movimento assegnato');
      setVersion((v) => v + 1);
      onChanged();
    } catch {}
  };

  if (movements.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardContent className="p-4">
        <p className="mb-2 text-sm font-medium">Da assegnare (IBAN non riconosciuto)</p>
        <div className="divide-y">
          {movements.map((movement) => (
            <div key={movement.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <MovementRow
                  movement={movement}
                  onChanged={() => {
                    setVersion((v) => v + 1);
                    onChanged();
                  }}
                />
                {movement.iban && <p className="text-xs text-muted-foreground">IBAN {movement.iban}</p>}
              </div>
              <div className="w-full sm:w-56">
                <ComboSelect
                  value=""
                  onChange={(v) => void assign(movement.id, v)}
                  options={buildings.map((b) => ({ value: b.id, label: b.name }))}
                  searchable
                  placeholder="Assegna a condominio"
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
