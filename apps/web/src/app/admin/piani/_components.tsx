import { useEffect, useState, type ReactElement } from 'react';
import { Pencil, Trash2, Check, X, Brain, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import type { PlanPeriod } from '@civicozero/shared';

import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
interface PlanConfigForm {
  maxBuildings: number;
  maxSessions: number;
  maxStaff: number;
  maxStorageMb: number;
  moduleFinance: boolean;
  moduleDelinquency: boolean;
  moduleAssemblies: boolean;
  moduleAi: boolean;
  moduleCommunications: boolean;
  moduleTicketing: boolean;
  moduleSmtpCustom: boolean;
  aiDocumentAnalysis: number;
  aiBankParsing: number;
  aiBalanceSummary: number;
  aiPreventivoSummary: number;
  aiBulkImport: number;
}

interface PlanForm {
  name: string;
  price: number;
  period: PlanPeriod;
  isPublic: boolean;
  isDefault: boolean;
  config: PlanConfigForm;
}

interface PlanRow {
  id: string;
  name: string;
  price: number;
  period: string;
  isPublic: boolean;
  maxBuildings: number;
  maxSessions: number;
  maxStorageMb: number;
  moduleAi: boolean;
  aiDocumentAnalysis: number;
  aiBankParsing: number;
}

interface PlansTableProps {
  rows: PlanResponseDto[];
  onEdit: (plan: PlanResponseDto) => void;
  onDelete: (id: string) => void;
}

function toRow(p: PlanResponseDto): PlanRow {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    period: p.period,
    isPublic: p.isPublic,
    maxBuildings: p.config.maxBuildings,
    maxSessions: p.config.maxSessions,
    maxStorageMb: p.config.maxStorageMb,
    moduleAi: p.config.moduleAi,
    aiDocumentAnalysis: p.config.aiDocumentAnalysis,
    aiBankParsing: p.config.aiBankParsing,
  };
}

function fmtPrice(row: PlanRow): string {
  if (row.price === 0) {
    return 'Gratuito';
  }
  const formatted = row.price.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  return `${formatted}/${row.period === 'month' ? 'mese' : 'anno'}`;
}

function fmtLimit(value: number, unlimited: string, suffix?: string): string {
  if (value === 0) {
    return unlimited;
  }
  return suffix ? `${String(value)} ${suffix}` : String(value);
}

function PlanActions({
  plan,
  onEdit,
  onDelete,
}: {
  plan: PlanResponseDto;
  onEdit: (p: PlanResponseDto) => void;
  onDelete: (id: string) => void;
}): ReactElement {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          onEdit(plan);
        }}
        aria-label="Modifica piano"
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          onDelete(plan.id);
        }}
        aria-label="Elimina piano"
      >
        <Trash2 className="h-4 w-4 text-red-500" />
      </Button>
    </div>
  );
}

function AiBadge({ active }: { active: boolean }): ReactElement {
  return active ? (
    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
      <Brain className="h-3 w-3 mr-1" />
      Attivo
    </Badge>
  ) : (
    <Badge variant="outline">Disattivo</Badge>
  );
}

function buildColumns(
  onEdit: (p: PlanResponseDto) => void,
  onDelete: (id: string) => void,
): DataListColumn<PlanResponseDto>[] {
  return [
    {
      header: 'Nome',
      cell: (p) => <span className="font-medium">{p.name}</span>,
    },
    { header: 'Prezzo', cell: (p) => fmtPrice(toRow(p)) },
    {
      header: 'Pubblico',
      cell: (p) =>
        p.isPublic ? <Check className="h-4 w-4 text-emerald-600" /> : <X className="h-4 w-4 text-muted-foreground" />,
    },
    { header: 'Max Immobili', cell: (p) => fmtLimit(p.config.maxBuildings, 'Illimitati') },
    { header: 'Max Sessioni', cell: (p) => fmtLimit(p.config.maxSessions, 'Illimitate') },
    { header: 'Storage', cell: (p) => fmtLimit(p.config.maxStorageMb, 'Illimitato', 'MB') },
    { header: 'AI', cell: (p) => <AiBadge active={p.config.moduleAi} /> },
    {
      header: 'Quote AI',
      cell: (p) => (
        <span className="text-xs text-muted-foreground">
          Doc: {p.config.aiDocumentAnalysis} &middot; Bank: {p.config.aiBankParsing}
        </span>
      ),
    },
    {
      header: 'Azioni',
      headerClassName: 'text-right w-24',
      className: 'text-right',
      cell: (p) => <PlanActions plan={p} onEdit={onEdit} onDelete={onDelete} />,
    },
  ];
}

function renderPlanMobile(
  plan: PlanResponseDto,
  onEdit: (p: PlanResponseDto) => void,
  onDelete: (id: string) => void,
): ReactElement {
  const row = toRow(plan);
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm">{row.name}</p>
          <p className="text-xs text-muted-foreground">{fmtPrice(row)}</p>
        </div>
        <PlanActions plan={plan} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <div className="flex items-center flex-wrap gap-2 mt-2 text-xs">
        <AiBadge active={row.moduleAi} />
        {row.isPublic && (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Pubblico
          </Badge>
        )}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Immobili</dt>
        <dd className="text-right">{fmtLimit(row.maxBuildings, 'Illimitati')}</dd>
        <dt className="text-muted-foreground">Sessioni</dt>
        <dd className="text-right">{fmtLimit(row.maxSessions, 'Illimitate')}</dd>
        <dt className="text-muted-foreground">Storage</dt>
        <dd className="text-right">{fmtLimit(row.maxStorageMb, 'Illimitato', 'MB')}</dd>
        <dt className="text-muted-foreground">AI doc/bank</dt>
        <dd className="text-right">
          {row.aiDocumentAnalysis} / {row.aiBankParsing}
        </dd>
      </dl>
    </>
  );
}

export function PlansTable({ rows, onEdit, onDelete }: PlansTableProps): ReactElement {
  return (
    <DataList
      data={rows}
      columns={buildColumns(onEdit, onDelete)}
      rowKey={(p) => p.id}
      renderMobile={(p) => renderPlanMobile(p, onEdit, onDelete)}
    />
  );
}

interface PlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  plan: PlanResponseDto | null;
}

const EMPTY_PLAN: PlanForm = {
  name: '',
  price: 0,
  period: 'month',
  isPublic: true,
  isDefault: false,
  config: {
    maxBuildings: 0,
    maxSessions: 1,
    maxStaff: 0,
    maxStorageMb: 0,
    moduleFinance: false,
    moduleDelinquency: false,
    moduleAssemblies: false,
    moduleAi: false,
    moduleCommunications: false,
    moduleTicketing: false,
    moduleSmtpCustom: false,
    aiDocumentAnalysis: 0,
    aiBankParsing: 0,
    aiBalanceSummary: 0,
    aiPreventivoSummary: 0,
    aiBulkImport: 0,
  },
};

function fromPlan(plan: PlanResponseDto): PlanForm {
  return {
    name: plan.name,
    price: plan.price,
    period: plan.period,
    isPublic: plan.isPublic,
    isDefault: plan.isDefault,
    config: {
      maxBuildings: plan.config.maxBuildings,
      maxSessions: plan.config.maxSessions,
      maxStaff: plan.config.maxStaff,
      maxStorageMb: plan.config.maxStorageMb,
      moduleFinance: plan.config.moduleFinance,
      moduleDelinquency: plan.config.moduleDelinquency,
      moduleAssemblies: plan.config.moduleAssemblies,
      moduleAi: plan.config.moduleAi,
      moduleCommunications: plan.config.moduleCommunications,
      moduleTicketing: plan.config.moduleTicketing,
      moduleSmtpCustom: plan.config.moduleSmtpCustom,
      aiDocumentAnalysis: plan.config.aiDocumentAnalysis,
      aiBankParsing: plan.config.aiBankParsing,
      aiBalanceSummary: plan.config.aiBalanceSummary,
      aiPreventivoSummary: plan.config.aiPreventivoSummary,
      aiBulkImport: plan.config.aiBulkImport,
    },
  };
}

export function PlanDialog({ open, onOpenChange, onSaved, plan }: PlanDialogProps): ReactElement {
  const [form, setForm] = useState(EMPTY_PLAN);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(plan ? fromPlan(plan) : EMPTY_PLAN);
    }
  }, [open, plan]);

  const canSubmit = form.name.trim().length >= 2 && form.price >= 0 && !submitting;

  const handleSubmit = async (): Promise<void> => {
    setSubmitting(true);
    try {
      if (plan) {
        await api(`/admin/plans/${plan.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        toast.success('Piano aggiornato');
      } else {
        await api('/admin/plans', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Piano creato');
      }
      onSaved();
      onOpenChange(false);
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  const setConfig = <K extends keyof PlanConfigForm>(key: K, value: PlanConfigForm[K]): void => {
    setForm((prev) => ({ ...prev, config: { ...prev.config, [key]: value } }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? 'Modifica Piano' : 'Crea Piano'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Generale</h3>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Nome Piano"
                type="text"
                value={form.name}
                placeholder="Es. Enterprise"
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, name: e.target.value }));
                }}
              />
              <TextField
                label="Prezzo (EUR)"
                type="number"
                value={form.price}
                min={0}
                step="0.01"
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }));
                }}
              />
              <FormField label="Periodo">
                <Select
                  value={form.period}
                  onValueChange={(v) => {
                    setForm((prev) => ({ ...prev, period: v as PlanPeriod }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="month">Mensile</SelectItem>
                    <SelectItem value="year">Annuale</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <div className="flex items-center justify-between rounded-md border p-3 col-span-2">
                <FormField label="Pubblico">
                  <p className="text-xs text-muted-foreground">Visibile nella pagina pricing</p>
                </FormField>
                <Switch
                  checked={form.isPublic}
                  onCheckedChange={(checked) => {
                    setForm((prev) => ({ ...prev, isPublic: checked }));
                  }}
                />
              </div>
              <div className="flex items-center justify-between rounded-md border p-3 col-span-2">
                <FormField label="Default per nuove iscrizioni">
                  <p className="text-xs text-muted-foreground">Assegnato automaticamente ai nuovi studi</p>
                </FormField>
                <Switch
                  checked={form.isDefault}
                  onCheckedChange={(checked) => {
                    setForm((prev) => ({ ...prev, isDefault: checked }));
                  }}
                />
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Limiti (0 = illimitato)</h3>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Max Immobili"
                type="number"
                value={form.config.maxBuildings}
                min={0}
                onChange={(e) => {
                  setConfig('maxBuildings', parseInt(e.target.value, 10) || 0);
                }}
              />
              <TextField
                label="Max Sessioni"
                type="number"
                value={form.config.maxSessions}
                min={0}
                onChange={(e) => {
                  setConfig('maxSessions', parseInt(e.target.value, 10) || 0);
                }}
              />
              <TextField
                label="Max Staff"
                type="number"
                value={form.config.maxStaff}
                min={0}
                onChange={(e) => {
                  setConfig('maxStaff', parseInt(e.target.value, 10) || 0);
                }}
              />
              <TextField
                label="Storage (MB)"
                type="number"
                value={form.config.maxStorageMb}
                min={0}
                onChange={(e) => {
                  setConfig('maxStorageMb', parseInt(e.target.value, 10) || 0);
                }}
              />
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Moduli</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['moduleFinance', 'Finanze'],
                  ['moduleDelinquency', 'Morosità'],
                  ['moduleAssemblies', 'Assemblee'],
                  ['moduleAi', 'AI'],
                  ['moduleCommunications', 'Comunicazioni'],
                  ['moduleTicketing', 'Ticketing'],
                  ['moduleSmtpCustom', 'SMTP personalizzato'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between rounded-md border p-3">
                  <Label>{label}</Label>
                  <Switch
                    checked={form.config[key]}
                    onCheckedChange={(checked) => {
                      setConfig(key, checked);
                    }}
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Quote AI mensili</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  ['aiDocumentAnalysis', 'Analisi documenti'],
                  ['aiBankParsing', 'Parsing bancario'],
                  ['aiBalanceSummary', 'Sintesi bilancio'],
                  ['aiPreventivoSummary', 'Sintesi preventivo'],
                  ['aiBulkImport', 'Import bulk'],
                ] as const
              ).map(([key, label]) => (
                <TextField
                  key={key}
                  label={label}
                  type="number"
                  min={0}
                  value={form.config[key]}
                  onChange={(e) => {
                    setConfig(key, parseInt(e.target.value, 10) || 0);
                  }}
                />
              ))}
            </div>
          </section>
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
          <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Salva
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
}

export function DeleteDialog({ open, onOpenChange, onDelete }: DeleteDialogProps): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Conferma Eliminazione</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Sei sicuro di voler eliminare questo piano? L&apos;azione non e reversibile.
        </p>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Annulla
          </Button>
          <Button variant="destructive" onClick={onDelete}>
            Elimina
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
