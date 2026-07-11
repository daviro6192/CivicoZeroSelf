'use client';

import { type ReactElement, useState } from 'react';
import { Upload, AlertCircle, CheckCircle2, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FilePicker } from '@/components/shared/file-picker';
import { toast } from 'sonner';
import { api, apiDownload } from '@/lib/api-client';
import type { BulkImportResponseDto } from '@civicozero/shared';
import { parseSheet, type FieldSpec } from './parse-xlsx';

interface ImportWizardProps<T> {
  title: string;
  description: string;
  templateUrl: string;
  templateFilename: string;
  uploadPath: string;
  specs: FieldSpec<T>[];
  renderPreviewRow: (item: T, idx: number) => ReactElement;
  previewHeaders: string[];
  onDone?: () => void;
}

interface ParsedState<T> {
  items: T[];
  rowErrors: { row: number; message: string }[];
}

interface State<T> {
  file: File | null;
  parsed: ParsedState<T> | null;
  importing: boolean;
  result: BulkImportResponseDto | null;
}

function UploadCard({
  title,
  description,
  templateUrl,
  templateFilename,
  file,
  onFile,
}: {
  title: string;
  description: string;
  templateUrl: string;
  templateFilename: string;
  file: File | null;
  onFile: (file: File | null) => void;
}): ReactElement {
  async function downloadTemplate(): Promise<void> {
    await apiDownload(templateUrl, templateFilename).catch(() => {
      toast.error('Errore download template');
    });
  }
  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Alert>
          <AlertDescription className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm">Scarica il template XLSX e compila le colonne richieste.</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void downloadTemplate();
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Scarica template
            </Button>
          </AlertDescription>
        </Alert>
        <FilePicker
          accept=".xlsx,.xls"
          buttonLabel="Scegli file XLSX"
          emptyLabel={file?.name ?? 'Nessun file selezionato'}
          onChange={(fl) => {
            onFile(fl?.[0] ?? null);
          }}
        />
      </CardContent>
    </Card>
  );
}

function PreviewCard<T>({
  parsed,
  previewHeaders,
  renderPreviewRow,
  importing,
  onImport,
}: {
  parsed: ParsedState<T>;
  previewHeaders: string[];
  renderPreviewRow: (item: T, idx: number) => ReactElement;
  importing: boolean;
  onImport: () => void;
}): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6 space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <p className="font-medium">{parsed.items.length} righe valide</p>
          {parsed.rowErrors.length > 0 && (
            <span className="text-sm text-amber-600">({parsed.rowErrors.length} errori)</span>
          )}
        </div>
        {parsed.rowErrors.length > 0 && <RowErrorsList errors={parsed.rowErrors} />}
        {parsed.items.length > 0 && (
          <PreviewTable items={parsed.items} headers={previewHeaders} renderRow={renderPreviewRow} />
        )}
        {parsed.items.length > 0 && (
          <Button disabled={importing} onClick={onImport}>
            {importing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
            Importa {parsed.items.length}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function RowErrorsList({ errors }: { errors: { row: number; message: string }[] }): ReactElement {
  return (
    <div className="space-y-1 text-sm bg-amber-50 rounded-md p-3 max-h-40 overflow-auto">
      {errors.map((e) => (
        <div key={`${String(e.row)}-${e.message}`} className="flex gap-2">
          <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            Riga {e.row}: {e.message}
          </span>
        </div>
      ))}
    </div>
  );
}

function PreviewTable<T>({
  items,
  headers,
  renderRow,
}: {
  items: T[];
  headers: string[];
  renderRow: (item: T, idx: number) => ReactElement;
}): ReactElement {
  return (
    <div className="overflow-x-auto border rounded-md">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            {headers.map((h) => (
              <th key={h} className="text-left px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{items.slice(0, 10).map((item, idx) => renderRow(item, idx))}</tbody>
      </table>
      {items.length > 10 && (
        <p className="text-xs text-muted-foreground px-3 py-2">+ altre {String(items.length - 10)} righe</p>
      )}
    </div>
  );
}

function ResultCard({ result }: { result: BulkImportResponseDto }): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6 space-y-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <p className="font-medium">Importazione completata</p>
        </div>
        <p className="text-sm">{result.created} elementi creati.</p>
        {result.errors.length > 0 && (
          <div className="space-y-1 text-sm bg-amber-50 rounded-md p-3 max-h-40 overflow-auto">
            {result.errors.map((e) => (
              <div key={`${String(e.index)}-${e.code}`} className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  Riga {e.index + 2}: {e.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function BulkImportWizard<T>(props: ImportWizardProps<T>): ReactElement {
  const [state, setState] = useState<State<T>>({ file: null, parsed: null, importing: false, result: null });

  async function handleFile(file: File | null): Promise<void> {
    if (!file) {
      setState({ file: null, parsed: null, importing: false, result: null });
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseSheet<T>(buf, props.specs);
      setState({ file, parsed, importing: false, result: null });
    } catch {
      toast.error('Errore lettura file');
    }
  }

  async function handleImport(): Promise<void> {
    if (!state.parsed || state.parsed.items.length === 0) {return;}
    setState((s) => ({ ...s, importing: true }));
    try {
      const result = await api<BulkImportResponseDto>(props.uploadPath, {
        method: 'POST',
        body: JSON.stringify({ items: state.parsed.items }),
      });
      setState((s) => ({ ...s, importing: false, result }));
      if (result.created > 0) {
        toast.success(`${String(result.created)} importati`);
        props.onDone?.();
      }
      if (result.errors.length > 0) {
        toast.error(`${String(result.errors.length)} righe scartate`);
      }
    } catch {
      setState((s) => ({ ...s, importing: false }));
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <UploadCard
        title={props.title}
        description={props.description}
        templateUrl={props.templateUrl}
        templateFilename={props.templateFilename}
        file={state.file}
        onFile={(f) => {
          void handleFile(f);
        }}
      />
      {state.parsed && (
        <PreviewCard
          parsed={state.parsed}
          previewHeaders={props.previewHeaders}
          renderPreviewRow={props.renderPreviewRow}
          importing={state.importing}
          onImport={() => {
            void handleImport();
          }}
        />
      )}
      {state.result && <ResultCard result={state.result} />}
    </div>
  );
}
