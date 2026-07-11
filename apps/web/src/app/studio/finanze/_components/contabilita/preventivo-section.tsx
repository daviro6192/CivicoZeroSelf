'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { BudgetResponseDto, AccountResponseDto, BudgetLineInputDto } from '@civicozero/shared/dto/finance';
import {
  type LineDraft,
  fmt,
  yearOptions,
  draftTotal,
  exportExcel,
  CreateBudgetCard,
  LineRow,
  AddLineRow,
} from './preventivo-views';

function useBudget(
  buildingId: string,
  fiscalYear: string,
): { budget: BudgetResponseDto | null; loading: boolean; reload: () => Promise<void> } {
  const [budget, setBudget] = useState<BudgetResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setBudget(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setBudget(
        await api<BudgetResponseDto>(`/budgets?buildingId=${buildingId}&fiscalYear=${fiscalYear}`, { silent: true }),
      );
    } catch {
      setBudget(null);
    } finally {
      setLoading(false);
    }
  }, [buildingId, fiscalYear]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { budget, loading, reload };
}

function EditorActions({
  saving,
  readOnly,
  onExport,
  onDelete,
  onSave,
}: {
  saving: boolean;
  readOnly: boolean;
  onExport: () => void;
  onDelete: () => void;
  onSave: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button size="sm" variant="outline" onClick={onExport}>
        <Download className="mr-2 h-4 w-4" />
        Esporta Excel
      </Button>
      {!readOnly && (
        <>
          <Button size="sm" variant="outline" onClick={onDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Elimina
          </Button>
          <Button size="sm" disabled={saving} onClick={onSave}>
            Salva
          </Button>
        </>
      )}
    </div>
  );
}

function useBudgetActions(
  budget: BudgetResponseDto,
  lines: LineDraft[],
  onChanged: () => void,
): { saving: boolean; save: () => Promise<void>; remove: () => Promise<void> } {
  const [saving, setSaving] = useState(false);

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      const payload: BudgetLineInputDto[] = lines.map((line) => ({
        accountId: line.accountId,
        amount: Math.round((Number(line.amount) || 0) * 100) / 100,
      }));
      await api(`/budgets/${budget.id}`, { method: 'PATCH', body: JSON.stringify({ lines: payload }) });
      toast.success('Preventivo salvato');
      onChanged();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const remove = async (): Promise<void> => {
    try {
      await api(`/budgets/${budget.id}`, { method: 'DELETE' });
      toast.success('Preventivo eliminato');
      onChanged();
    } catch {}
  };

  return { saving, save, remove };
}

function BudgetEditor({
  budget,
  accounts,
  readOnly,
  onChanged,
}: {
  budget: BudgetResponseDto;
  accounts: AccountResponseDto[];
  readOnly: boolean;
  onChanged: () => void;
}): ReactElement {
  const [lines, setLines] = useState<LineDraft[]>([]);
  const { saving, save, remove } = useBudgetActions(budget, lines, onChanged);

  useEffect(() => {
    setLines(
      budget.lines.map((line) => ({
        accountId: line.accountId,
        code: line.code,
        name: line.name,
        amount: String(line.amount),
      })),
    );
  }, [budget]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Preventivo {budget.fiscalYear}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="divide-y">
          {lines.map((line, index) => (
            <LineRow
              key={line.accountId}
              line={line}
              readOnly={readOnly}
              onAmount={(value) => {
                setLines((prev) => prev.map((l, i) => (i === index ? { ...l, amount: value } : l)));
              }}
              onRemove={() => {
                setLines((prev) => prev.filter((_, i) => i !== index));
              }}
            />
          ))}
          {lines.length === 0 && <p className="py-2 text-xs text-muted-foreground">Nessuna voce nel preventivo</p>}
        </div>
        {!readOnly && (
          <AddLineRow
            accounts={accounts}
            lines={lines}
            onAdd={(account) => {
              setLines((prev) => [
                ...prev,
                { accountId: account.id, code: account.code, name: account.name, amount: '0' },
              ]);
            }}
          />
        )}
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm font-semibold">
          <span>Totale preventivo</span>
          <span className="tabular-nums">{fmt(draftTotal(lines))}</span>
        </div>
        <EditorActions
          saving={saving}
          readOnly={readOnly}
          onExport={() => {
            exportExcel(budget.fiscalYear, lines);
          }}
          onDelete={() => void remove()}
          onSave={() => void save()}
        />
      </CardContent>
    </Card>
  );
}

function PreventivoBody({
  loading,
  budget,
  readOnly,
  fiscalYear,
  buildingId,
  accounts,
  reload,
}: {
  loading: boolean;
  budget: BudgetResponseDto | null;
  readOnly: boolean;
  fiscalYear: string;
  buildingId: string;
  accounts: AccountResponseDto[];
  reload: () => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!budget) {
    if (readOnly) {
      return <p className="py-8 text-center text-sm text-muted-foreground">Nessun preventivo per il {fiscalYear}</p>;
    }
    return <CreateBudgetCard fiscalYear={fiscalYear} buildingId={buildingId} onCreated={reload} />;
  }
  return <BudgetEditor budget={budget} accounts={accounts} readOnly={readOnly} onChanged={reload} />;
}

export function PreventivoSection({
  buildingId,
  readOnly = false,
}: {
  buildingId: string;
  readOnly?: boolean;
}): ReactElement {
  const [fiscalYear, setFiscalYear] = useState(String(new Date().getFullYear() + 1));
  const { budget, loading, reload } = useBudget(buildingId, fiscalYear);
  const [accounts, setAccounts] = useState<AccountResponseDto[]>([]);

  useEffect(() => {
    if (!buildingId || readOnly) {
      return;
    }
    api<AccountResponseDto[]>(`/accounting/accounts?buildingId=${buildingId}`)
      .then(setAccounts)
      .catch(() => {});
  }, [buildingId, readOnly]);

  return (
    <div className="space-y-4">
      <div className="max-w-[160px]">
        <ComboSelect label="Esercizio" value={fiscalYear} onChange={setFiscalYear} options={yearOptions()} />
      </div>
      <PreventivoBody
        loading={loading}
        budget={budget}
        readOnly={readOnly}
        fiscalYear={fiscalYear}
        buildingId={buildingId}
        accounts={accounts}
        reload={() => void reload()}
      />
    </div>
  );
}
