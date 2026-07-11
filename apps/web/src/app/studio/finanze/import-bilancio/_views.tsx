'use client';

import { type ReactElement, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Upload, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { FilePicker } from '@/components/shared/file-picker';
import type { BalanceSheetResponseDto, BalanceSheetType } from '@civicozero/shared';
import { downloadTemplate, type ParsedRow } from './_lib';
import type { State } from './_state';

function yearOptions(): number[] {
  const now = new Date().getFullYear();
  return [now - 1, now, now + 1];
}

export function SettingsCard({
  buildingId,
  onBuildingChange,
  year,
  onYearChange,
  type,
  onTypeChange,
  buildings,
}: {
  buildingId: string;
  onBuildingChange: (v: string) => void;
  year: string;
  onYearChange: (v: string) => void;
  type: BalanceSheetType;
  onTypeChange: (v: BalanceSheetType) => void;
  buildings: { id: string; name: string }[];
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">Impostazioni bilancio</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField label="Immobile">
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
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Anno">
            <Select value={year} onValueChange={onYearChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions().map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Tipo">
            <Select
              value={type}
              onValueChange={(v) => {
                onTypeChange(v as BalanceSheetType);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="preventivo">Preventivo</SelectItem>
                <SelectItem value="consuntivo">Consuntivo</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
}

export function UploadCard({ onFileChange }: { onFileChange: (file: File | null) => void }): ReactElement {
  const handleFile = (e: ChangeEvent<HTMLInputElement>): void => {
    onFileChange(e.target.files?.[0] ?? null);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">Carica file XLSX</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4 rounded-xl bg-muted/40 border border-dashed">
          <Upload className="h-5 w-5 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Template di esempio</p>
            <p className="text-xs text-muted-foreground">
              Colonne: categoria, fornitore, importo, note. Il fornitore deve corrispondere al nome di un fornitore dell
              immobile.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={downloadTemplate} className="w-full sm:w-auto">
            <Download className="h-4 w-4 mr-2" />
            Scarica
          </Button>
        </div>
        <FormField label="File XLSX (.xlsx)" htmlFor="import-file">
          <FilePicker
            id="import-file"
            accept=".xlsx,.xls"
            onChange={(files) => {
              const fake = { target: { files } } as unknown as React.ChangeEvent<HTMLInputElement>;
              handleFile(fake);
            }}
          />
        </FormField>
      </CardContent>
    </Card>
  );
}

function PreviewRow({ row }: { row: ParsedRow }): ReactElement {
  const hasErrors = row.errors.length > 0;
  return (
    <div
      className={`p-2 sm:p-3 rounded-md border text-xs sm:text-sm ${
        hasErrors ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'
      }`}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-medium">{row.line.category || '(senza categoria)'}</span>
        <span className="text-muted-foreground">€ {row.line.amount.toFixed(2)}</span>
        {row.supplierName && <span className="text-muted-foreground">/ {row.supplierName}</span>}
      </div>
      {row.line.notes && <p className="text-muted-foreground mt-1 break-words">{row.line.notes}</p>}
      {row.errors.map((e, i) => (
        <p key={i} className="text-red-600 mt-1">
          - {e}
        </p>
      ))}
    </div>
  );
}

export function PreviewCard({ rows }: { rows: ParsedRow[] }): ReactElement {
  const validCount = rows.filter((r) => r.errors.length === 0).length;
  const errorCount = rows.length - validCount;
  const total = rows.filter((r) => r.errors.length === 0).reduce((sum, r) => sum + r.line.amount, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">Anteprima ({rows.length} righe)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3 mb-4 text-sm">
          <span className="inline-flex items-center gap-1 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" /> {validCount} valide
          </span>
          {errorCount > 0 && (
            <span className="inline-flex items-center gap-1 text-red-600">
              <AlertCircle className="h-4 w-4" /> {errorCount} con errori
            </span>
          )}
          <span className="ml-auto text-muted-foreground">Totale valido: € {total.toFixed(2)}</span>
        </div>
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {rows.map((row) => (
            <PreviewRow key={row.index} row={row} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ResultCard({
  result,
  onReset,
}: {
  result: BalanceSheetResponseDto;
  onReset: () => void;
}): ReactElement {
  const router = useRouter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg">Importazione completata</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-emerald-600 inline-flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          Bilancio {result.type} {result.year} creato con {result.lines?.length ?? 0} righe (totale €{' '}
          {result.total.toFixed(2)})
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onReset}>
            Importa un altro
          </Button>
          <Button
            onClick={() => {
              router.push('/studio/finanze');
            }}
          >
            Vai a Finanze
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ImportFooter({
  state,
  onCancel,
  onSubmit,
}: {
  state: State;
  onCancel: () => void;
  onSubmit: () => void;
}): ReactElement {
  const disabled =
    state.submitting || !state.buildingId || state.rows.length === 0 || state.rows.some((r) => r.errors.length > 0);
  return (
    <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
      <Button variant="outline" onClick={onCancel}>
        Annulla
      </Button>
      <Button disabled={disabled} onClick={onSubmit}>
        {state.submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        Importa {state.rows.length > 0 ? `${String(state.rows.length)} righe` : ''}
      </Button>
    </div>
  );
}
