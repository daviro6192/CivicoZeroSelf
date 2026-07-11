'use client';

import { type ReactElement, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Upload as UploadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { FilePicker } from '@/components/shared/file-picker';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { getAccessToken } from '@/lib/api-client';
import { type FormState, DocumentFormFields, useCondominiByBuilding } from './_components';

const ACCEPTED_MIME_TYPES = '.pdf,.docx,.xlsx,.jpg,.jpeg,.png';
const MAX_BYTES = 10 * 1024 * 1024;

const ERROR_MESSAGES: Record<string, string> = {
  STORAGE_QUOTA_EXCEEDED: 'Quota di storage esaurita. Aggiorna il piano per caricare altri documenti.',
  UNSUPPORTED_FILE_TYPE: 'Tipo di file non supportato. Usa PDF, DOCX, XLSX, JPG o PNG.',
  FILE_TOO_LARGE: 'File troppo grande (max 10 MB)',
};

function buildUploadFormData(state: FormState): FormData {
  const formData = new FormData();
  if (state.file) {
    formData.append('file', state.file);
  }
  formData.append('name', state.name.trim());
  formData.append('category', state.category);
  const optional: Record<string, string> = {
    buildingId: state.buildingId,
    notes: state.notes.trim(),
    condominoId: state.condominoId,
    expirationDate: state.expirationDate ? new Date(state.expirationDate).toISOString() : '',
    reminderAdvanceDays: state.reminderAdvanceDays,
    recurrenceMonths: state.recurrenceMonths,
  };
  for (const [key, value] of Object.entries(optional)) {
    if (value) {
      formData.append(key, value);
    }
  }
  return formData;
}

async function uploadDocument(state: FormState): Promise<{ ok: boolean; code?: string; message?: string }> {
  if (!state.file) {
    return { ok: false, code: 'FILE_REQUIRED' };
  }
  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch('/api/v1/documents', { method: 'POST', headers, body: buildUploadFormData(state) });
  if (res.ok) {
    return { ok: true };
  }
  const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  return { ok: false, code: body.code, message: body.message };
}

function validateForm(state: FormState): string | null {
  if (!state.file) {
    return 'Seleziona un file';
  }
  if (!state.name.trim() || !state.category) {
    return 'Compila nome e categoria';
  }
  if (state.category === 'sicurezza' && !state.expirationDate) {
    return 'Inserisci la data di scadenza';
  }
  return null;
}

function FileSelectCard({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Seleziona file</CardTitle>
      </CardHeader>
      <CardContent>
        <FilePicker
          accept={ACCEPTED_MIME_TYPES}
          fileName={file?.name}
          onChange={(files) => {
            const fake = { target: { files } } as unknown as React.ChangeEvent<HTMLInputElement>;
            onChange(fake);
          }}
        />
        {file && <p className="text-xs text-muted-foreground mt-2">{(file.size / 1024).toFixed(0)} KB</p>}
      </CardContent>
    </Card>
  );
}

function DetailsCard({
  state,
  updateState,
  submitting,
  onCancel,
  onSubmit,
}: {
  state: FormState;
  updateState: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: () => Promise<void>;
}): ReactElement {
  const buildings = useBuildingOptions();
  const condomini = useCondominiByBuilding(state.buildingId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dettagli documento</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <DocumentFormFields state={state} updateState={updateState} buildings={buildings} condomini={condomini} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onCancel} disabled={submitting}>
              Annulla
            </Button>
            <Button
              onClick={() => {
                void onSubmit();
              }}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UploadIcon className="h-4 w-4 mr-2" />}
              Carica documento
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DocumentUploadPageInner(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<FormState>({
    file: null,
    name: '',
    category: searchParams.get('category') ?? '',
    buildingId: searchParams.get('buildingId') ?? '',
    notes: '',
    condominoId: '',
    expirationDate: '',
    reminderAdvanceDays: '',
    recurrenceMonths: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const updateState = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) {
      return;
    }
    if (picked.size > MAX_BYTES) {
      toast.error('File troppo grande (max 10 MB)');
      return;
    }
    setState((prev) => ({ ...prev, file: picked, name: prev.name || picked.name.replace(/\.[^.]+$/, '') }));
  }, []);

  const navigateBack = useCallback(() => {
    router.push('/studio/documenti');
  }, [router]);

  const handleSubmit = useCallback(async () => {
    const error = validateForm(state);
    if (error) {
      toast.error(error);
      return;
    }
    setSubmitting(true);
    try {
      const result = await uploadDocument(state);
      if (result.ok) {
        toast.success('Documento caricato');
        navigateBack();
        return;
      }
      toast.error(ERROR_MESSAGES[result.code ?? ''] ?? result.message ?? 'Errore durante il caricamento');
    } catch {
      toast.error('Errore di rete durante il caricamento');
    } finally {
      setSubmitting(false);
    }
  }, [state, navigateBack]);

  return (
    <div>
      <PageHeader
        title="Carica Documento"
        breadcrumbs={[{ label: 'Documenti', href: '/studio/documenti' }, { label: 'Carica Documento' }]}
      />
      <div className="max-w-2xl mx-auto space-y-6">
        <FileSelectCard file={state.file} onChange={handleFileChange} />
        <DetailsCard
          state={state}
          updateState={updateState}
          submitting={submitting}
          onCancel={navigateBack}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}

export default function DocumentUploadPage(): ReactElement {
  return (
    <Suspense>
      <DocumentUploadPageInner />
    </Suspense>
  );
}
