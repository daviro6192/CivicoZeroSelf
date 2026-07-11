'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileUpload } from '@/components/shared/file-upload';
import { api } from '@/lib/api-client';
import { resolveErrorMessage } from '@/lib/error-messages';
import type { ImportBankStatementsResponseDto } from '@civicozero/shared/dto/finance';

function resultBadge(r: { error?: string; buildingId?: string; buildingName?: string }): {
  variant: 'default' | 'secondary' | 'destructive';
  label: string;
} {
  if (r.error) {
    return { variant: 'destructive', label: 'Errore' };
  }
  if (r.buildingId) {
    return { variant: 'default', label: r.buildingName ?? 'Smistato' };
  }
  return { variant: 'secondary', label: 'Da assegnare' };
}

function ImportSummary({ response }: { response: ImportBankStatementsResponseDto }): ReactElement {
  const s = response.summary;
  return (
    <div className="space-y-3">
      <p className="text-sm">
        Hai caricato <span className="font-semibold">{s.rows}</span> movimenti:{' '}
        <span className="font-semibold">{s.entrate}</span> in entrata, <span className="font-semibold">{s.uscite}</span>{' '}
        in uscita
        {s.duplicates > 0 && ` · ${String(s.duplicates)} già importati (saltati)`}
      </p>
      {s.perBuilding.length > 0 && (
        <div className="space-y-1">
          {s.perBuilding.map((b) => (
            <p key={b.buildingId} className="text-sm text-muted-foreground">
              {b.buildingName}: {b.rows} movimenti
            </p>
          ))}
        </div>
      )}
      {s.unassigned > 0 && (
        <p className="text-sm text-destructive">{s.unassigned} movimenti non smistati (IBAN non riconosciuto)</p>
      )}
      <div className="max-h-48 divide-y overflow-y-auto">
        {response.results.map((r, index) => (
          <div
            key={`${r.fileName}-${String(index)}`}
            className="flex items-center justify-between gap-3 py-1.5 text-sm"
          >
            <span className="min-w-0 truncate">
              {r.fileName}
              {r.error && (
                <span className="block text-xs text-destructive">{resolveErrorMessage({ code: r.error })}</span>
              )}
            </span>
            <Badge variant={resultBadge(r).variant}>{resultBadge(r).label}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

interface BancaImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

export function BancaImportDialog({ open, onClose, onImported }: BancaImportDialogProps): ReactElement {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [response, setResponse] = useState<ImportBankStatementsResponseDto | null>(null);

  const handleImport = async (): Promise<void> => {
    if (files.length === 0) {
      toast.error('Seleziona almeno un file');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append('files', file);
      }
      const result = await api<ImportBankStatementsResponseDto>('/bank-movements/import', {
        method: 'POST',
        body: formData,
      });
      setResponse(result);
      toast.success(`Import completato: ${String(result.summary.rows)} movimenti`);
      onImported();
    } catch {
    } finally {
      setUploading(false);
    }
  };

  const handleClose = (): void => {
    setFiles([]);
    setResponse(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          handleClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importa estratti conto</DialogTitle>
        </DialogHeader>
        {response ? (
          <ImportSummary response={response} />
        ) : (
          <FileUpload
            accept=".csv,.xlsx,.xls,.txt,.cbi"
            label="Trascina i file dell'home banking (Excel, CSV, CBI): lo smistamento sul condominio avviene via IBAN"
            multiple
            onChange={setFiles}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={uploading}>
            Chiudi
          </Button>
          {!response && (
            <Button onClick={() => void handleImport()} disabled={uploading || files.length === 0}>
              {uploading ? 'Importazione...' : `Importa ${files.length > 0 ? String(files.length) : ''} file`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
