'use client';

import { type ReactElement, type ChangeEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Upload, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { PageHeader } from '@/components/shared/page-header';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { api } from '@/lib/api-client';
import type { BulkCreateMaintenanceResponseDto } from '@civicozero/shared';
import { parseMaintenanceFile, downloadTemplate, type ParsedRow } from './_lib';

function FileUploadCard({
  buildingId,
  onBuildingChange,
  onFileChange,
  buildings,
}: {
  buildingId: string;
  onBuildingChange: (v: string) => void;
  onFileChange: (file: File | null) => void;
  buildings: { id: string; name: string }[];
}): ReactElement {
  const handleFile = (e: ChangeEvent<HTMLInputElement>): void => {
    onFileChange(e.target.files?.[0] ?? null);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Importa interventi da file XLSX</CardTitle>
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
        <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-dashed">
          <Upload className="h-5 w-5 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Template di esempio</p>
            <p className="text-xs text-muted-foreground">
              File XLSX con le colonne titolo, categoria, priorità, costo, descrizione, note, data_programmata,
              fornitore_id.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Scarica
          </Button>
        </div>
        <FormField label="File XLSX (.xlsx)" htmlFor="import-file">
          <input
            id="import-file"
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFile}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
          />
        </FormField>
      </CardContent>
    </Card>
  );
}

function PreviewCard({ rows }: { rows: ParsedRow[] }): ReactElement {
  const validCount = rows.filter((r) => r.errors.length === 0).length;
  const errorCount = rows.length - validCount;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Anteprima ({rows.length} righe)</CardTitle>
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
        </div>
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {rows.map((row) => (
            <div
              key={row.index}
              className={`p-2 rounded-md border text-xs ${row.errors.length > 0 ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'}`}
            >
              <p className="font-medium">
                Riga {row.index + 1}: {row.item.title || '(titolo mancante)'}
              </p>
              {row.errors.map((e, i) => (
                <p key={i} className="text-red-600 mt-1">
                  - {e}
                </p>
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ResultCard({
  result,
  onReset,
}: {
  result: BulkCreateMaintenanceResponseDto;
  onReset: () => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Importazione completata</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-emerald-600 inline-flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {result.created} manutenzioni create con successo
        </p>
        {result.errors.length > 0 && (
          <div>
            <p className="text-sm text-red-600 mb-2">Errori ({result.errors.length}):</p>
            <ul className="text-xs space-y-1">
              {result.errors.map((e, i) => (
                <li key={i} className="text-red-600">
                  Riga {e.rowIndex + 1}: {e.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-3 pt-3">
          <Button variant="outline" onClick={onReset}>
            Importa altro file
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface State {
  buildingId: string;
  rows: ParsedRow[];
  result: BulkCreateMaintenanceResponseDto | null;
  submitting: boolean;
}

interface UseImportApi {
  state: State;
  setBuildingId: (v: string) => void;
  loadFile: (file: File | null) => Promise<void>;
  submit: () => Promise<void>;
  reset: () => void;
}

function useImport(): UseImportApi {
  const [state, setState] = useState<State>({ buildingId: '', rows: [], result: null, submitting: false });
  async function loadFile(file: File | null): Promise<void> {
    if (!file) {
      setState((s) => ({ ...s, rows: [] }));
      return;
    }
    try {
      const rows = await parseMaintenanceFile(file);
      setState((s) => ({ ...s, rows }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore parsing file');
    }
  }
  async function submit(): Promise<void> {
    if (!state.buildingId || state.rows.length === 0) {
      toast.error('Seleziona immobile e carica un file');
      return;
    }
    if (state.rows.some((r) => r.errors.length > 0)) {
      toast.error('Risolvi gli errori nel file prima di importare');
      return;
    }
    setState((s) => ({ ...s, submitting: true }));
    try {
      const result = await api<BulkCreateMaintenanceResponseDto>('/maintenances/bulk', {
        method: 'POST',
        body: JSON.stringify({ buildingId: state.buildingId, items: state.rows.map((r) => r.item) }),
      });
      setState((s) => ({ ...s, result, submitting: false }));
      if (result.errors.length === 0) {
        toast.success(`${String(result.created)} manutenzioni create`);
      }
    } catch {
      setState((s) => ({ ...s, submitting: false }));
    }
  }
  const setBuildingId = (v: string): void => {
    setState((s) => ({ ...s, buildingId: v }));
  };
  const reset = (): void => {
    setState({ buildingId: '', rows: [], result: null, submitting: false });
  };
  return { state, setBuildingId, loadFile, submit, reset };
}

function ImportFooter({
  state,
  onCancel,
  onSubmit,
}: {
  state: State;
  onCancel: () => void;
  onSubmit: () => void;
}): ReactElement {
  return (
    <div className="flex gap-3 justify-end">
      <Button variant="outline" onClick={onCancel}>
        Annulla
      </Button>
      <Button disabled={state.submitting || !state.buildingId || state.rows.length === 0} onClick={onSubmit}>
        {state.submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        Importa {state.rows.length > 0 ? `${String(state.rows.length)} righe` : ''}
      </Button>
    </div>
  );
}

export default function MaintenanceImportPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const { state, setBuildingId, loadFile, submit, reset } = useImport();
  const breadcrumbs = [{ label: 'Interventi', href: '/studio/interventi' }, { label: 'Importa' }];
  if (state.result) {
    return (
      <div>
        <PageHeader title="Importa interventi" breadcrumbs={breadcrumbs} />
        <div className="max-w-2xl mx-auto">
          <ResultCard result={state.result} onReset={reset} />
        </div>
      </div>
    );
  }
  return (
    <div>
      <PageHeader title="Importa interventi" breadcrumbs={breadcrumbs} />
      <div className="max-w-2xl mx-auto space-y-6">
        <FileUploadCard
          buildingId={state.buildingId}
          onBuildingChange={setBuildingId}
          onFileChange={(f) => {
            void loadFile(f);
          }}
          buildings={buildings}
        />
        {state.rows.length > 0 && <PreviewCard rows={state.rows} />}
        <ImportFooter
          state={state}
          onCancel={() => {
            router.push('/studio/interventi');
          }}
          onSubmit={() => {
            void submit();
          }}
        />
      </div>
    </div>
  );
}
