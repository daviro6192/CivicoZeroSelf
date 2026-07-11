'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { TITOLI, type Titolo } from '@civicozero/shared/types/enums';
import { UnitInfoCards, type UnitDetail } from '../_components';

interface CondominoOption {
  id: string;
  name: string;
}

function useCondominiOptions(buildingId: string, active: boolean): CondominoOption[] {
  const [options, setOptions] = useState<CondominoOption[]>([]);
  const load = useCallback(async () => {
    if (!active) {
      return;
    }
    try {
      const res = await api<{ data: { id: string; firstName: string; lastName: string }[] }>(
        `/condomini?buildingId=${buildingId}&limit=100`,
      );
      setOptions(res.data.map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}` })));
    } catch {
      setOptions([]);
    }
  }, [buildingId, active]);

  useEffect(() => {
    void load();
  }, [load]);
  return options;
}

const TITOLO_OPTIONS = TITOLI.map((t) => ({ value: t, label: t.replace('_', ' ') }));

interface UnitDetailViewProps {
  unit: UnitDetail;
  buildingId: string;
  onUnitUpdated: (unit: UnitDetail) => void;
}

export function UnitDetailView({ unit, buildingId, onUnitUpdated }: UnitDetailViewProps): ReactElement {
  const [adding, setAdding] = useState(false);
  const [titoloChange, setTitoloChange] = useState<{ condominoId: string } | null>(null);
  const [pendingCondominoId, setPendingCondominoId] = useState('');
  const [pendingTitolo, setPendingTitolo] = useState<Titolo>('proprietario');
  const condominiOptions = useCondominiOptions(buildingId, adding);

  const reset = (): void => {
    setAdding(false);
    setTitoloChange(null);
    setPendingCondominoId('');
    setPendingTitolo('proprietario');
  };

  const handleAdd = useCallback(async () => {
    if (!pendingCondominoId) {
      return;
    }
    try {
      const res = await api<UnitDetail>(`/units/${unit.id}/condomini`, {
        method: 'POST',
        body: JSON.stringify({ condominoId: pendingCondominoId, titolo: pendingTitolo }),
      });
      onUnitUpdated(res);
      reset();
      toast.success('Titolare aggiunto');
    } catch {
      toast.error("Errore durante l'aggiunta del titolare");
    }
  }, [unit.id, pendingCondominoId, pendingTitolo, onUnitUpdated]);

  const handleRemove = useCallback(
    async (condominoId: string) => {
      if (!confirm("Rimuovere il titolare dall'unità?")) {
        return;
      }
      try {
        const res = await api<UnitDetail>(`/units/${unit.id}/condomini/${condominoId}`, { method: 'DELETE' });
        onUnitUpdated(res);
        toast.success('Titolare rimosso');
      } catch {
        toast.error('Errore durante la rimozione del titolare');
      }
    },
    [unit.id, onUnitUpdated],
  );

  const handleChangeTitolo = useCallback(async () => {
    if (!titoloChange) {
      return;
    }
    try {
      const res = await api<UnitDetail>(`/units/${unit.id}/condomini/${titoloChange.condominoId}`, {
        method: 'PATCH',
        body: JSON.stringify({ titolo: pendingTitolo }),
      });
      onUnitUpdated(res);
      reset();
      toast.success('Titolo aggiornato');
    } catch {
      toast.error("Errore durante l'aggiornamento del titolo");
    }
  }, [unit.id, titoloChange, pendingTitolo, onUnitUpdated]);

  const handleSetMain = useCallback(
    async (condominoId: string) => {
      try {
        const res = await api<UnitDetail>(`/units/${unit.id}/condomini/${condominoId}`, {
          method: 'PATCH',
          body: JSON.stringify({ isMain: true }),
        });
        onUnitUpdated(res);
        toast.success('Principale aggiornato');
      } catch {
        toast.error("Errore durante l'aggiornamento del principale");
      }
    },
    [unit.id, onUnitUpdated],
  );

  return (
    <>
      <UnitInfoCards
        unit={unit}
        onAddCondomino={() => {
          reset();
          setAdding(true);
        }}
        onRemoveCondomino={(condominoId) => {
          void handleRemove(condominoId);
        }}
        onChangeTitolo={(condominoId) => {
          const current = unit.condomini.find((uc) => uc.condominoId === condominoId);
          setPendingTitolo((current?.titolo ?? 'proprietario') as Titolo);
          setTitoloChange({ condominoId });
        }}
        onSetMain={(condominoId) => {
          void handleSetMain(condominoId);
        }}
      />
      {adding && (
        <Card className="max-w-md mt-4">
          <CardContent className="pt-4 space-y-3">
            <ComboSelect
              label="Condomino"
              value={pendingCondominoId}
              onChange={(v) => {
                setPendingCondominoId(v);
              }}
              options={condominiOptions
                .filter((c) => !unit.condomini.some((uc) => uc.condominoId === c.id))
                .map((c) => ({ value: c.id, label: c.name }))}
              searchable
              placeholder="Seleziona condomino"
            />
            <ComboSelect
              label="Titolo"
              value={pendingTitolo}
              onChange={(v) => {
                setPendingTitolo(v as Titolo);
              }}
              options={TITOLO_OPTIONS}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  void handleAdd();
                }}
              >
                Aggiungi
              </Button>
              <Button variant="outline" size="sm" onClick={reset}>
                Annulla
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {titoloChange && (
        <Card className="max-w-md mt-4">
          <CardContent className="pt-4 space-y-3">
            <ComboSelect
              label="Nuovo titolo"
              value={pendingTitolo}
              onChange={(v) => {
                setPendingTitolo(v as Titolo);
              }}
              options={TITOLO_OPTIONS}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  void handleChangeTitolo();
                }}
              >
                Salva
              </Button>
              <Button variant="outline" size="sm" onClick={reset}>
                Annulla
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
