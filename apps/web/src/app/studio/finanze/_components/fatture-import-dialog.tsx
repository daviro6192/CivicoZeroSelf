'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileUpload } from '@/components/shared/file-upload';
import { api } from '@/lib/api-client';
import type { ImportInvoicesXmlResponseDto, ImportInvoiceXmlResultDto } from '@civicozero/shared/dto/invoices';

const OUTCOME_BADGES: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> =
  {
    acquired: { label: 'Acquisita', variant: 'default' },
    suspended: { label: 'Sospesa', variant: 'destructive' },
    duplicate: { label: 'Duplicato', variant: 'secondary' },
    error: { label: 'Errore', variant: 'destructive' },
  };

function ResultRow({ result }: { result: ImportInvoiceXmlResultDto }): ReactElement {
  const badge = OUTCOME_BADGES[result.outcome] ?? { label: result.outcome, variant: 'outline' as const };
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className="min-w-0 truncate">
        {result.fileName}
        {result.number && <span className="text-muted-foreground"> · {result.number}</span>}
        {result.error && <span className="block text-xs text-destructive">{result.error}</span>}
      </span>
      <Badge variant={badge.variant}>{badge.label}</Badge>
    </div>
  );
}

function ImportDialogBody({
  response,
  onFilesChange,
}: {
  response: ImportInvoicesXmlResponseDto | null;
  onFilesChange: (files: File[]) => void;
}): ReactElement {
  if (!response) {
    return (
      <FileUpload
        accept=".xml,text/xml,application/xml"
        label="Carica gli XML esportati dal Cassetto Fiscale"
        multiple
        onChange={onFilesChange}
      />
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {response.summary.acquired} acquisite · {response.summary.suspended} sospese · {response.summary.duplicate}{' '}
        duplicati · {response.summary.errors} errori
      </p>
      <div className="max-h-64 divide-y overflow-y-auto">
        {response.results.map((result, index) => (
          <ResultRow key={`${result.fileName}-${String(index)}`} result={result} />
        ))}
      </div>
    </div>
  );
}

interface ImportXmlDialogProps {
  open: boolean;
  onClose: () => void;
  buildingId: string;
  onImported: () => void;
}

export function ImportXmlDialog({ open, onClose, buildingId, onImported }: ImportXmlDialogProps): ReactElement {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [response, setResponse] = useState<ImportInvoicesXmlResponseDto | null>(null);

  const handleImport = async (): Promise<void> => {
    if (files.length === 0) {
      toast.error('Seleziona almeno un file XML');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('buildingId', buildingId);
      for (const file of files) {
        formData.append('files', file);
      }
      const result = await api<ImportInvoicesXmlResponseDto>('/invoices/import-xml', {
        method: 'POST',
        body: formData,
      });
      setResponse(result);
      if (result.summary.errors === 0) {
        toast.success(`Import completato: ${String(result.summary.total)} fatture elaborate`);
      } else {
        toast.warning(`Import completato con ${String(result.summary.errors)} errori`);
      }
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
          <DialogTitle>Importa fatture XML (FatturaPA)</DialogTitle>
        </DialogHeader>
        <ImportDialogBody response={response} onFilesChange={setFiles} />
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
