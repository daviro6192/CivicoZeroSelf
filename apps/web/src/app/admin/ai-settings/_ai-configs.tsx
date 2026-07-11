'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';
import type { AdminAiConfigDto } from '@civicozero/shared/dto/admin';
import { EditDrawer } from './_ai-configs-editor';

const OPERATION_LABELS: Record<string, string> = {
  document_analysis: 'Analisi documento',
  bank_parsing: 'Parsing estratto conto',
  balance_summary: 'Sintesi consuntivo',
  preventivo_summary: 'Sintesi preventivo',
  bulk_import: 'Mapping import massivo',
  balance_import: 'Import bilancio AI',
};

function opLabel(op: string): string {
  return OPERATION_LABELS[op] ?? op;
}

function useConfigsList(): {
  configs: AdminAiConfigDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [configs, setConfigs] = useState<AdminAiConfigDto[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<AdminAiConfigDto[]>('/admin/ai-configs');
      setConfigs(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { configs, loading, reload };
}

function ConfigCard({ cfg, onEdit }: { cfg: AdminAiConfigDto; onEdit: () => void }): ReactElement {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold">{opLabel(cfg.operationType)}</h3>
          {cfg.isDefault ? (
            <Badge variant="outline" className="text-xs shrink-0">
              Default
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs shrink-0">
              Modificato
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground mb-3 break-words">
          Modello: <span className="font-mono">{cfg.model || 'default (env)'}</span>
        </p>
        {cfg.updatedAt && (
          <p className="text-[11px] text-muted-foreground mb-3">
            Aggiornato: {new Date(cfg.updatedAt).toLocaleString('it-IT')}
          </p>
        )}
        <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5 mr-1.5" /> Modifica
        </Button>
      </CardContent>
    </Card>
  );
}

export function AiConfigsPanel(): ReactElement {
  const { configs, loading, reload } = useConfigsList();
  const [editing, setEditing] = useState<AdminAiConfigDto | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {configs.map((c) => (
          <ConfigCard
            key={c.operationType}
            cfg={c}
            onEdit={(): void => {
              setEditing(c);
            }}
          />
        ))}
      </div>
      {editing && (
        <EditDrawer
          cfg={editing}
          onClose={(): void => {
            setEditing(null);
          }}
          onSaved={(): void => {
            void reload();
          }}
        />
      )}
    </>
  );
}
