'use client';

import { type ReactElement } from 'react';
import { Sparkles, Link2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { AIProcessing } from '@/components/shared/ai-processing';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { FilePicker } from '@/components/shared/file-picker';
import type { UseAiBankStatement, BankStatementParsedItem } from '@/hooks/use-ai-bank-statement';

const ACCEPT_AI = '.pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg';

export interface BuildingOption {
  id: string;
  name: string;
}

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

function pickVariant(value: number): 'default' | 'secondary' | 'outline' {
  if (value >= 0.9) {
    return 'default';
  }
  if (value >= 0.7) {
    return 'secondary';
  }
  return 'outline';
}

function ConfidenceBadge({ value }: { value: number }): ReactElement {
  return <Badge variant={pickVariant(value)}>{String(Math.round(value * 100))}%</Badge>;
}

function ReconciliationBadge({ item }: { item: BankStatementParsedItem }): ReactElement | null {
  if (!item.reconciliation) {
    return null;
  }
  const r = item.reconciliation;
  return (
    <Badge variant={r.confidence >= 0.9 ? 'default' : 'outline'} className="text-xs flex items-center gap-1">
      <Link2 className="h-3 w-3" />
      {r.reason}
    </Badge>
  );
}

export function Step1AiUpload({
  buildings,
  buildingId,
  onBuildingChange,
  file,
  onFileChange,
}: {
  buildings: BuildingOption[];
  buildingId: string;
  onBuildingChange: (id: string) => void;
  file: File | null;
  onFileChange: (f: File | null) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          1. Seleziona immobile e carica estratto conto
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <FormField label="Immobile di destinazione">
          <Select value={buildingId} onValueChange={onBuildingChange}>
            <SelectTrigger>
              <SelectValue placeholder="Seleziona un immobile" />
            </SelectTrigger>
            <SelectContent>
              {buildings.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="File estratto conto (PDF, XLSX, XLS, CSV, immagine)" htmlFor="ai-file">
          <FilePicker
            id="ai-file"
            accept={ACCEPT_AI}
            onChange={(files) => {
              onFileChange(files?.[0] ?? null);
            }}
            fileName={file?.name}
          />
        </FormField>
        <p className="text-xs text-muted-foreground">
          L&apos;AI estrarrà i movimenti, suggerirà categoria e proverà a riconciliare con rate/fatture esistenti.
          Verifica sempre i risultati prima di confermare.
        </p>
      </CardContent>
    </Card>
  );
}

function ProcessingBody({ summary }: { summary: UseAiBankStatement }): ReactElement | null {
  if (summary.status !== 'queued' && summary.status !== 'processing') {
    return null;
  }
  return <AIProcessing progress={summary.progress} phaseLabel={summary.step ?? 'Lettura estratto...'} />;
}

function CompletedBody({ summary }: { summary: UseAiBankStatement }): ReactElement | null {
  if (summary.status !== 'completed' || !summary.result) {
    return null;
  }
  return (
    <>
      <AiDisclaimer message={summary.result.disclaimer} warnings={summary.result.warnings} />
      <p className="text-sm text-muted-foreground">
        {String(summary.result.parsed?.items.length ?? 0)} movimenti estratti. Procedi alla revisione.
      </p>
    </>
  );
}

function FailedBody({ summary }: { summary: UseAiBankStatement }): ReactElement | null {
  if (summary.status !== 'failed' && summary.status !== 'dead') {
    return null;
  }
  return (
    <p className="text-sm text-destructive">
      Elaborazione fallita: {summary.error ?? 'errore sconosciuto'}. Riprova oppure usa il caricamento manuale CSV/XLSX.
    </p>
  );
}

export function Step2AiProcessing({ summary }: { summary: UseAiBankStatement }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>2. Elaborazione AI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ProcessingBody summary={summary} />
        <CompletedBody summary={summary} />
        <FailedBody summary={summary} />
      </CardContent>
    </Card>
  );
}

function ThresholdRow({
  threshold,
  onThresholdChange,
  total,
  selectedCount,
}: {
  threshold: number;
  onThresholdChange: (v: number) => void;
  total: number;
  selectedCount: number;
}): ReactElement {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <Label htmlFor="thr" className="text-sm">
        Soglia auto-conferma
      </Label>
      <Select
        value={threshold.toFixed(2)}
        onValueChange={(v) => {
          onThresholdChange(parseFloat(v));
        }}
      >
        <SelectTrigger id="thr" className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="0.95">95%</SelectItem>
          <SelectItem value="0.85">85%</SelectItem>
          <SelectItem value="0.70">70%</SelectItem>
          <SelectItem value="0.00">tutte</SelectItem>
        </SelectContent>
      </Select>
      <span className="text-sm text-muted-foreground">
        {selectedCount} di {total} righe selezionate
      </span>
    </div>
  );
}

interface PreviewItem {
  item: BankStatementParsedItem;
  idx: number;
  selected: boolean;
}

function buildPreviewColumns(onToggle: (idx: number) => void): DataListColumn<PreviewItem>[] {
  return [
    {
      header: '',
      cell: (p) => (
        <Checkbox
          checked={p.selected}
          onCheckedChange={() => {
            onToggle(p.idx);
          }}
        />
      ),
      className: 'w-10',
      headerClassName: 'w-10',
    },
    { header: 'Data', cell: (p) => p.item.date },
    {
      header: 'Descrizione',
      cell: (p) => <span className="max-w-64 truncate inline-block">{p.item.description}</span>,
    },
    {
      header: 'Importo',
      cell: (p) => <span className="font-mono">{fmt(p.item.amount)}</span>,
      className: 'text-right',
      headerClassName: 'text-right',
    },
    { header: 'Categoria', cell: (p) => <Badge variant="secondary">{p.item.category}</Badge> },
    {
      header: 'Confidenza',
      cell: (p) => <ConfidenceBadge value={Math.min(p.item.confidenceParse, p.item.confidenceCategory)} />,
    },
    { header: 'Riconciliazione', cell: (p) => <ReconciliationBadge item={p.item} /> },
  ];
}

function PreviewMobileCard({ p, onToggle }: { p: PreviewItem; onToggle: (idx: number) => void }): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <label className="flex items-start gap-2 cursor-pointer min-w-0">
          <Checkbox
            checked={p.selected}
            onCheckedChange={() => {
              onToggle(p.idx);
            }}
          />
          <div className="min-w-0">
            <p className="text-sm truncate">{p.item.description}</p>
            <p className="text-xs text-muted-foreground">{p.item.date}</p>
          </div>
        </label>
        <span className="font-mono text-sm shrink-0">{fmt(p.item.amount)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{p.item.category}</Badge>
        <ConfidenceBadge value={Math.min(p.item.confidenceParse, p.item.confidenceCategory)} />
        <ReconciliationBadge item={p.item} />
      </div>
    </div>
  );
}

export function Step3AiPreview({
  items,
  selectedIdx,
  onToggle,
  threshold,
  onThresholdChange,
}: {
  items: BankStatementParsedItem[];
  selectedIdx: ReadonlySet<number>;
  onToggle: (idx: number) => void;
  threshold: number;
  onThresholdChange: (v: number) => void;
}): ReactElement {
  const rows: PreviewItem[] = items.map((item, idx) => ({ item, idx, selected: selectedIdx.has(idx) }));
  return (
    <Card>
      <CardHeader>
        <CardTitle>3. Rivedi e conferma</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ThresholdRow
          threshold={threshold}
          onThresholdChange={onThresholdChange}
          total={items.length}
          selectedCount={selectedIdx.size}
        />
        <div className="max-h-[600px] overflow-y-auto">
          <DataList
            data={rows}
            columns={buildPreviewColumns(onToggle)}
            renderMobile={(p) => <PreviewMobileCard p={p} onToggle={onToggle} />}
            rowKey={(p) => `${p.item.date}-${String(p.idx)}`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
