'use client';

import { type ReactElement, useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { ATTACHMENT_KIND_OPTIONS, DOCUMENT_CATEGORY_OPTIONS } from './attachment-options';

interface Props {
  assemblyId: string;
  defaultKind: string;
  onDone: () => void;
}

interface UploadInput {
  file: File;
  name: string;
  category: string;
  kind: string;
}

async function uploadAttachment(assemblyId: string, input: UploadInput): Promise<void> {
  const fd = new FormData();
  fd.append('file', input.file);
  fd.append('name', input.name);
  fd.append('category', input.category);
  fd.append('kind', input.kind);
  await api(`/assemblies/${assemblyId}/attachments/upload`, { method: 'POST', body: fd });
}

export function AttachmentUploadTab({ assemblyId, defaultKind, onDone }: Props): ReactElement {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('altro');
  const [kind, setKind] = useState(defaultKind);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    if (!file || !name.trim()) {
      toast.error('Nome e file richiesti');
      return;
    }
    setSubmitting(true);
    try {
      await uploadAttachment(assemblyId, { file, name, category, kind });
      toast.success('Documento caricato e allegato');
      onDone();
    } catch {
      toast.error('Errore durante il caricamento');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
        }}
        className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground file:px-4 file:py-2"
      />
      {file && (
        <p className="text-xs text-muted-foreground">
          {file.name} - {Math.round(file.size / 1024)} KB
        </p>
      )}
      <TextField
        label="Nome documento"
        type="text"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
        }}
        placeholder="Es. Verbale assemblea firmato"
      />
      <ComboSelect
        label="Categoria"
        value={category}
        onChange={(v) => {
          setCategory(v);
        }}
        options={DOCUMENT_CATEGORY_OPTIONS}
        placeholder="Categoria"
      />
      <ComboSelect
        label="Tipologia allegato"
        value={kind}
        onChange={(v) => {
          setKind(v);
        }}
        options={ATTACHMENT_KIND_OPTIONS}
        placeholder="Tipologia"
      />
      <div className="flex justify-end">
        <Button
          disabled={submitting}
          onClick={() => {
            void handleSubmit();
          }}
        >
          <Upload className="h-4 w-4 mr-1" />
          Carica e allega
        </Button>
      </div>
    </div>
  );
}
