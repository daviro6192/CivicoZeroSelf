'use client';

import { type ReactElement, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { AiDisclaimer } from '@/components/shared/ai-disclaimer';
import { AIProcessing } from '@/components/shared/ai-processing';
import { FilePicker } from '@/components/shared/file-picker';
import type { AiBalanceImportLine, UseAiBalanceImport } from '@/hooks/use-ai-balance-import';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

export interface BuildingOption {
  id: string;
  name: string;
}

export function Step1({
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
          1. Seleziona immobile e carica documento bilancio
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
        <FormField label="File bilancio (PDF, immagine)" htmlFor="ai-bal-file">
          <FilePicker
            id="ai-bal-file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(files) => {
              onFileChange(files?.[0] ?? null);
            }}
            fileName={file?.name}
          />
        </FormField>
        <p className="text-xs text-muted-foreground">
          L&apos;AI legge le pagine del documento ed estrae anno, tipo (preventivo/consuntivo) e voci con importi.
          Verifica sempre prima di importare.
        </p>
      </CardContent>
    </Card>
  );
}

function Step2Completed({ ai }: { ai: UseAiBalanceImport }): ReactElement | null {
  if (ai.status !== 'completed' || !ai.result) {
    return null;
  }
  const count = ai.result.parsed?.lines.length ?? 0;
  return (
    <>
      <AiDisclaimer message={ai.result.disclaimer} warnings={ai.result.warnings} />
      <p className="text-sm text-muted-foreground">
        {count > 0 && ai.result.parsed
          ? `${String(count)} voci estratte (${ai.result.parsed.type} ${String(ai.result.parsed.year)}). Procedi alla revisione.`
          : 'Nessun bilancio riconosciuto. Riprova con un altro documento.'}
      </p>
    </>
  );
}

function Step2Failed({ ai }: { ai: UseAiBalanceImport }): ReactElement | null {
  if (ai.status !== 'failed' && ai.status !== 'dead') {
    return null;
  }
  return <p className="text-sm text-destructive">Elaborazione fallita: {ai.error ?? 'errore sconosciuto'}.</p>;
}

export function Step2({ ai }: { ai: UseAiBalanceImport }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>2. Elaborazione AI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {(ai.status === 'queued' || ai.status === 'processing') && (
          <AIProcessing progress={ai.progress} phaseLabel={ai.step ?? 'Analisi pagine in corso...'} />
        )}
        <Step2Completed ai={ai} />
        <Step2Failed ai={ai} />
      </CardContent>
    </Card>
  );
}

function LineRow({
  line,
  onChange,
  onRemove,
}: {
  line: AiBalanceImportLine;
  onChange: (next: AiBalanceImportLine) => void;
  onRemove: () => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-12 gap-2 items-center">
      <Input
        className="col-span-6"
        value={line.category}
        onChange={(e) => {
          onChange({ ...line, category: e.target.value });
        }}
      />
      <Input
        className="col-span-4"
        type="number"
        step="0.01"
        value={line.amount}
        onChange={(e) => {
          onChange({ ...line, amount: parseFloat(e.target.value) || 0 });
        }}
      />
      <Button variant="ghost" size="sm" className="col-span-2" onClick={onRemove}>
        Rimuovi
      </Button>
    </div>
  );
}

export function Step3({
  lines,
  year,
  type,
  confidence,
  onYearChange,
  onTypeChange,
  onLineChange,
  onLineRemove,
}: {
  lines: AiBalanceImportLine[];
  year: number;
  type: 'preventivo' | 'consuntivo';
  confidence: number;
  onYearChange: (y: number) => void;
  onTypeChange: (t: 'preventivo' | 'consuntivo') => void;
  onLineChange: (idx: number, next: AiBalanceImportLine) => void;
  onLineRemove: (idx: number) => void;
}): ReactElement {
  const total = useMemo(() => lines.reduce((sum, l) => sum + l.amount, 0), [lines]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>3. Rivedi e conferma</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-4 items-end">
          <FormField label="Anno">
            <Input
              type="number"
              className="w-24"
              value={year}
              onChange={(e) => {
                onYearChange(parseInt(e.target.value, 10) || year);
              }}
            />
          </FormField>
          <FormField label="Tipo">
            <Select
              value={type}
              onValueChange={(v) => {
                onTypeChange(v as 'preventivo' | 'consuntivo');
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="preventivo">Preventivo</SelectItem>
                <SelectItem value="consuntivo">Consuntivo</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <Badge variant="secondary">Confidenza AI: {String(Math.round(confidence * 100))}%</Badge>
        </div>
        <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground border-b pb-2">
          <span className="col-span-6">Voce</span>
          <span className="col-span-4">Importo (EUR)</span>
          <span className="col-span-2" />
        </div>
        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {lines.map((l, idx) => (
            <LineRow
              key={String(idx)}
              line={l}
              onChange={(next) => {
                onLineChange(idx, next);
              }}
              onRemove={() => {
                onLineRemove(idx);
              }}
            />
          ))}
        </div>
        <p className="text-sm font-medium text-right">Totale: {fmt(total)}</p>
      </CardContent>
    </Card>
  );
}

export function Step4Result({
  result,
  onReset,
}: {
  result: { id: string; year: number; type: string; total: number; linesCount: number };
  onReset: () => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>4. Bilancio importato</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm">
          Bilancio <strong>{result.type}</strong> {String(result.year)} creato con {String(result.linesCount)} voci.
          Totale {fmt(result.total)}.
        </p>
        <Button onClick={onReset}>Nuovo import</Button>
      </CardContent>
    </Card>
  );
}
