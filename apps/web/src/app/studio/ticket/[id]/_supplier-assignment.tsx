'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';

interface SupplierOption {
  id: string;
  company: string;
}

interface SuppliersResponse {
  data: SupplierOption[];
}

// carica tutti i fornitori dello studio: l'assegnazione di un fornitore a un ticket non deve
// essere limitata ai soli fornitori gia collegati all'immobile del ticket.
function useSuppliers(): SupplierOption[] {
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  useEffect(() => {
    api<SuppliersResponse>(`/suppliers?limit=200`)
      .then((res) => {
        setSuppliers(res.data);
      })
      .catch(() => {});
  }, []);
  return suppliers;
}

interface SupplierAssignmentCardProps {
  ticketId: string;
  currentSupplierId?: string;
  currentSupplierName?: string;
  onSaved: () => Promise<void>;
}

export function SupplierAssignmentCard({
  ticketId,
  currentSupplierId,
  currentSupplierName,
  onSaved,
}: SupplierAssignmentCardProps): ReactElement {
  const suppliers = useSuppliers();
  const [selectedId, setSelectedId] = useState(currentSupplierId ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedId(currentSupplierId ?? '');
  }, [currentSupplierId]);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await api(`/tickets/${ticketId}`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedSupplierId: selectedId || null }),
      });
      toast.success(selectedId ? 'Fornitore assegnato' : 'Assegnazione rimossa');
      await onSaved();
    } catch {
      toast.error("Errore nell'assegnazione del fornitore");
    } finally {
      setSaving(false);
    }
  }, [ticketId, selectedId, onSaved]);

  const dirty = selectedId !== (currentSupplierId ?? '');
  const options = [
    { value: '', label: 'Nessun fornitore' },
    ...suppliers.map((s) => ({ value: s.id, label: s.company })),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Fornitore Assegnato</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {currentSupplierName && !dirty && (
          <p className="text-sm">
            <span className="text-muted-foreground">Attuale: </span>
            <strong>{currentSupplierName}</strong>
          </p>
        )}
        <ComboSelect
          label="Seleziona fornitore"
          value={selectedId}
          onChange={setSelectedId}
          options={options}
          searchable
          placeholder="Nessuno"
        />
        {dirty && (
          <Button
            size="sm"
            disabled={saving}
            onClick={() => {
              void save();
            }}
          >
            {saving ? 'Salvataggio...' : 'Salva assegnazione'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
