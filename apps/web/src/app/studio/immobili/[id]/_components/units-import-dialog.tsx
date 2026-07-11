'use client';

import { type ReactElement, useState } from 'react';
import { Upload, Download, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FilePicker } from '@/components/shared/file-picker';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { api, ApiClientError } from '@/lib/api-client';
import { toast } from 'sonner';
import type { UnitsImportResponseDto } from '@civicozero/shared';

const TEMPLATE_ROWS = [
  'numero;piano;tipo;superficie;millesimi;foglio;particella;subalterno;categoria catastale;rendita catastale;occupanti',
  '12A;3;appartamento;85,5;45,5;125;340;5;A/2;750,00;3',
  '12B;3;box_auto;15;8;125;340;6;C/6;120,00;',
];

function downloadCsvTemplate(): void {
  const content = `﻿${TEMPLATE_ROWS.join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-unita.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function ErrorList({ errors }: { errors: UnitsImportResponseDto['errors'] }): ReactElement {
  return (
    <div className="space-y-1 rounded-md bg-amber-50 p-3 text-sm max-h-48 overflow-auto">
      {errors.map((e) => (
        <div key={`${String(e.row)}-${e.field ?? ''}-${e.message}`} className="flex gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Riga {e.row}
            {e.field ? `, campo ${e.field}` : ''}: {e.message}
          </span>
        </div>
      ))}
    </div>
  );
}

function ResultView({ result }: { result: UnitsImportResponseDto }): ReactElement {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-600" />
        <p className="font-medium">
          {result.created} unità create
          {result.skipped > 0 ? `, ${String(result.skipped)} righe saltate` : ''}
        </p>
      </div>
      {result.errors.length > 0 && <ErrorList errors={result.errors} />}
    </div>
  );
}

interface UnitsImportDialogProps {
  buildingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

interface UseUnitsImport {
  file: File | null;
  setFile: (file: File | null) => void;
  importing: boolean;
  result: UnitsImportResponseDto | null;
  reset: () => void;
  runImport: () => Promise<void>;
}

function useUnitsImport(buildingId: string, onImported: () => void): UseUnitsImport {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<UnitsImportResponseDto | null>(null);

  const reset = (): void => {
    setFile(null);
    setImporting(false);
    setResult(null);
  };

  const runImport = async (): Promise<void> => {
    if (!file) {
      return;
    }
    setImporting(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api<UnitsImportResponseDto>(`/units/import?buildingId=${buildingId}`, { method: 'POST', body });
      setResult(res);
      if (res.created > 0) {
        toast.success(`${String(res.created)} unità importate`);
        onImported();
      } else {
        toast.error('Nessuna unità importata, controlla gli errori');
      }
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Errore durante l'importazione");
    } finally {
      setImporting(false);
    }
  };

  return { file, setFile, importing, result, reset, runImport };
}

export function UnitsImportDialog(props: UnitsImportDialogProps): ReactElement {
  const { buildingId, open, onOpenChange, onImported } = props;
  const { file, setFile, importing, result, reset, runImport } = useUnitsImport(buildingId, onImported);

  const handleOpenChange = (next: boolean): void => {
    if (!next) {
      reset();
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Importa unità da file</DialogTitle>
          <DialogDescription>
            Carica un file CSV o XLSX con una riga per unità. Le intestazioni sono in italiano e i numeri accettano la
            virgola come separatore decimale.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm">Scarica il template di esempio e compila le colonne.</span>
              <Button variant="outline" size="sm" onClick={downloadCsvTemplate} className="self-start sm:self-auto">
                <Download className="h-4 w-4 mr-2" />
                Scarica template CSV
              </Button>
            </AlertDescription>
          </Alert>

          <FilePicker
            accept=".csv,.xlsx,.xls"
            buttonLabel="Scegli file"
            emptyLabel={file?.name ?? 'Nessun file selezionato'}
            onChange={(files) => {
              setFile(files?.[0] ?? null);
            }}
          />

          {result && <ResultView result={result} />}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              handleOpenChange(false);
            }}
            disabled={importing}
          >
            Chiudi
          </Button>
          <Button
            onClick={() => {
              void runImport();
            }}
            disabled={importing || !file}
          >
            {importing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
            Importa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
