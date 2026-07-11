'use client';

import { type ReactElement } from 'react';
import { Send, Loader2, X, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import { FilePicker } from '@/components/shared/file-picker';
import {
  TICKET_DESCRIPTION_MAX,
  TICKET_DESCRIPTION_MIN,
  TICKET_TITLE_MAX,
  TICKET_TITLE_MIN,
  validators,
} from '@/lib/validators';

export interface FormState {
  buildingId: string;
  condominoId: string;
  title: string;
  description: string;
  category: string;
  priority: string;
}

export interface BuildingOption {
  id: string;
  name: string;
}

export interface CondominoOption {
  id: string;
  firstName: string;
  lastName: string;
}

interface Props {
  form: FormState;
  buildings: BuildingOption[];
  condomini: CondominoOption[];
  saving: boolean;
  valid: boolean;
  files: File[];
  onFilesChange: (files: File[]) => void;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onSubmit: (e: React.SyntheticEvent) => void;
  onCancel: () => void;
}

function AttachmentsField({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }): ReactElement {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-1.5">
        <Paperclip className="h-4 w-4" />
        Allegati
      </label>
      <FilePicker
        multiple
        buttonLabel="Aggiungi file"
        emptyLabel={files.length === 0 ? 'Nessun allegato' : `${String(files.length)} file selezionati`}
        onChange={(fl) => {
          if (!fl) {return;}
          onChange([...files, ...Array.from(fl)]);
        }}
      />
      {files.length > 0 && (
        <ul className="space-y-1.5 mt-2">
          {files.map((f, idx) => (
            <li
              key={`${f.name}-${String(idx)}`}
              className="flex items-center justify-between gap-2 text-sm bg-muted/50 rounded-md px-3 py-1.5"
            >
              <span className="truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => {
                  onChange(files.filter((_, i) => i !== idx));
                }}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Rimuovi allegato"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TicketCreateForm({
  form,
  buildings,
  condomini,
  saving,
  valid,
  files,
  onFilesChange,
  onChange,
  onSubmit,
  onCancel,
}: Props): ReactElement {
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-6">
      <ComboSelect
        label="Immobile"
        required
        value={form.buildingId}
        onChange={(v) => {
          onChange('buildingId', v);
        }}
        options={buildings.map((b) => ({ value: b.id, label: b.name }))}
        searchable
        placeholder="Seleziona immobile"
      />

      <ComboSelect
        label="Condomino"
        required
        value={form.condominoId}
        onChange={(v) => {
          onChange('condominoId', v);
        }}
        options={condomini.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))}
        searchable
        placeholder={form.buildingId ? 'Seleziona condomino' : 'Seleziona prima un immobile'}
        disabled={!form.buildingId}
      />

      <TextField
        label="Titolo"
        placeholder="Descrivi brevemente il problema"
        value={form.title}
        onChange={(e) => {
          onChange('title', e.target.value);
        }}
        minLength={TICKET_TITLE_MIN}
        maxLength={TICKET_TITLE_MAX}
        required
        validator={validators.minLength(TICKET_TITLE_MIN)}
      />

      <TextareaField
        label="Descrizione"
        value={form.description}
        placeholder="Fornisci maggiori dettagli..."
        maxLength={TICKET_DESCRIPTION_MAX}
        minLength={TICKET_DESCRIPTION_MIN}
        rows={5}
        onChange={(e) => {
          onChange('description', e.target.value);
        }}
        required
        validator={validators.minLength(TICKET_DESCRIPTION_MIN)}
      />

      <ComboSelect
        label="Categoria"
        required
        value={form.category}
        onChange={(v) => {
          onChange('category', v);
        }}
        options={[
          { value: 'intervento', label: 'Intervento' },
          { value: 'disturbo', label: 'Disturbo' },
          { value: 'documenti', label: 'Documenti' },
          { value: 'strutturale', label: 'Strutturale' },
        ]}
        placeholder="Seleziona una categoria"
      />

      <ComboSelect
        label="Priorità"
        value={form.priority}
        onChange={(v) => {
          onChange('priority', v);
        }}
        options={[
          { value: 'bassa', label: 'Bassa' },
          { value: 'media', label: 'Media' },
          { value: 'alta', label: 'Alta' },
        ]}
      />

      <AttachmentsField files={files} onChange={onFilesChange} />

      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <Button type="submit" size="lg" disabled={!valid || saving} className="w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Crea ticket
        </Button>
        <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </form>
  );
}
