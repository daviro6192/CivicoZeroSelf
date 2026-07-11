import { useEffect, useState, type ReactElement } from 'react';
import { Brain, Filter, Settings2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';

import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import { FormField } from '@/components/ui/form-field';
const OPERATION_TYPES = [
  { value: 'documentAnalysis', label: 'Analisi Documenti' },
  { value: 'bankParsing', label: 'Parsing Bancario' },
  { value: 'balanceSummary', label: 'Sintesi Bilancio' },
  { value: 'preventivoSummary', label: 'Sintesi Preventivo' },
  { value: 'bulkImport', label: 'Import Bulk' },
] as const;

interface AiUsageRow {
  studioId: string;
  studioName: string;
  operationsUsed: number;
  quota: number;
  tokensConsumed: number;
  costUsd: number;
  plan: string;
}

function fmtUsd(n: number): string {
  return n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
}

function usagePct(row: AiUsageRow): number {
  return row.quota > 0 ? Math.round((row.operationsUsed / row.quota) * 100) : 0;
}

function UsagePill({ row }: { row: AiUsageRow }): ReactElement {
  if (row.quota <= 0) {
    return <span className="text-muted-foreground text-sm">N/A</span>;
  }
  const pct = usagePct(row);
  return (
    <Badge variant="outline" className={cn(getUsageColor(pct))}>
      {pct}%
    </Badge>
  );
}

function buildUsageColumns(onOverride: (id: string) => void): DataListColumn<AiUsageRow>[] {
  return [
    { header: 'Studio', cell: (r) => <span className="font-medium">{r.studioName}</span> },
    { header: 'Piano', cell: (r) => <Badge variant="outline">{r.plan}</Badge> },
    { header: 'Operazioni', cell: (r) => r.operationsUsed },
    { header: 'Quota', cell: (r) => (r.quota === 0 ? '-' : r.quota) },
    { header: 'Token', cell: (r) => r.tokensConsumed.toLocaleString('it-IT') },
    { header: 'Costo', cell: (r) => <span className="font-mono text-xs">{fmtUsd(r.costUsd)}</span> },
    { header: 'Utilizzo', cell: (r) => <UsagePill row={r} /> },
    {
      header: '',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (r) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onOverride(r.studioId);
          }}
          disabled={r.quota === 0}
        >
          <Settings2 className="h-4 w-4 mr-1" />
          Override
        </Button>
      ),
    },
  ];
}

function renderUsageMobile(r: AiUsageRow, onOverride: (id: string) => void): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm flex-1 min-w-0 truncate">{r.studioName}</p>
        <UsagePill row={r} />
      </div>
      <div className="flex items-center gap-2 mb-2">
        <Badge variant="outline">{r.plan}</Badge>
        <span className="text-xs text-muted-foreground">
          {r.operationsUsed}/{r.quota === 0 ? '-' : r.quota} op &middot; {r.tokensConsumed.toLocaleString('it-IT')}{' '}
          token
        </span>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => {
          onOverride(r.studioId);
        }}
        disabled={r.quota === 0}
      >
        <Settings2 className="h-4 w-4 mr-1" />
        Override Quota
      </Button>
    </>
  );
}

interface UsageTableProps {
  data: AiUsageRow[];
  year: number;
  monthLabels: string[];
  selectedMonth: number;
  onMonthChange: (month: number) => void;
  onOverride: (studioId: string) => void;
}

export function UsageTable({
  data,
  year,
  monthLabels,
  selectedMonth,
  onMonthChange,
  onOverride,
}: UsageTableProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full gap-3">
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Utilizzo AI per Studio
          </CardTitle>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              className="text-sm border rounded-md px-2 py-1 bg-background w-full sm:w-auto"
              value={selectedMonth}
              onChange={(e) => {
                onMonthChange(Number(e.target.value));
              }}
            >
              {monthLabels.map((m, i) => (
                <option key={m} value={i}>
                  {m} {year}
                </option>
              ))}
            </select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <DataList
          data={data}
          columns={buildUsageColumns(onOverride)}
          rowKey={(r) => r.studioId}
          renderMobile={(r) => renderUsageMobile(r, onOverride)}
        />
      </CardContent>
    </Card>
  );
}

function getUsageColor(percent: number): string {
  if (percent >= 90) {
    return 'bg-red-50 text-red-700 border-red-200';
  }
  if (percent >= 60) {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
}

interface OverrideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studioId: string | null;
  onSaved: () => void;
}

interface OverrideForm {
  operationType: string;
  newQuota: number;
  reason: string;
}

const EMPTY_OVERRIDE: OverrideForm = { operationType: 'documentAnalysis', newQuota: 100, reason: '' };

export function OverrideDialog({ open, onOpenChange, studioId, onSaved }: OverrideDialogProps): ReactElement {
  const [form, setForm] = useState(EMPTY_OVERRIDE);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_OVERRIDE);
    }
  }, [open]);

  const handleSubmit = async (): Promise<void> => {
    if (!studioId) {
      return;
    }
    setSubmitting(true);
    try {
      await api(`/admin/studios/${studioId}/ai-quota-override`, {
        method: 'POST',
        body: JSON.stringify({
          operationType: form.operationType,
          newQuota: form.newQuota,
          reason: form.reason || undefined,
        }),
      });
      toast.success('Quota AI aggiornata');
      onSaved();
      onOpenChange(false);
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Override Quota AI</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <FormField label="Operazione">
            <Select
              value={form.operationType}
              onValueChange={(v) => {
                setForm((prev) => ({ ...prev, operationType: v }));
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPERATION_TYPES.map((op) => (
                  <SelectItem key={op.value} value={op.value}>
                    {op.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <TextField
            label="Nuova Quota Operazioni"
            type="number"
            value={form.newQuota}
            min={0}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, newQuota: parseInt(e.target.value, 10) || 0 }));
            }}
          />
          <div>
            <TextareaField
              label="Motivazione (opzionale)"
              value={form.reason}
              maxLength={500}
              rows={3}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, reason: e.target.value }));
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            La nuova quota sarà effettiva dal prossimo ciclo di fatturazione.
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Annulla
          </Button>
          <Button
            disabled={submitting || !studioId}
            onClick={() => {
              void handleSubmit();
            }}
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Salva
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
