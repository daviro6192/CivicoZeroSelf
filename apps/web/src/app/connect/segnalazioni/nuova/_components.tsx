import { type ReactElement } from 'react';
import { Building2, Paperclip, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ComboSelect } from '@/components/ui/combo-select';
import {
  TICKET_DESCRIPTION_MAX,
  TICKET_DESCRIPTION_MIN,
  TICKET_TITLE_MAX,
  TICKET_TITLE_MIN,
  validators,
} from '@/lib/validators';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import { FilePicker } from '@/components/shared/file-picker';
interface ReportFormFieldsProps {
  title: string;
  onTitleChange: (v: string) => void;
  description: string;
  onDescriptionChange: (v: string) => void;
  category: string;
  onCategoryChange: (v: string) => void;
  priority: string;
  onPriorityChange: (v: string) => void;
  buildingName: string;
  files: File[];
  onFilesChange: (files: File[]) => void;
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
          if (!fl) {
            return;
          }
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

export function ReportFormFields({
  title,
  onTitleChange,
  description,
  onDescriptionChange,
  category,
  onCategoryChange,
  priority,
  onPriorityChange,
  buildingName,
  files,
  onFilesChange,
}: ReportFormFieldsProps): ReactElement {
  return (
    <>
      <TextField
        label="Titolo"
        id="title"
        placeholder="Descrivi brevemente il problema"
        value={title}
        onChange={(e) => {
          onTitleChange(e.target.value);
        }}
        minLength={TICKET_TITLE_MIN}
        maxLength={TICKET_TITLE_MAX}
        required
        validator={validators.minLength(TICKET_TITLE_MIN)}
      />

      <TextareaField
        label="Descrizione"
        id="description"
        value={description}
        placeholder="Fornisci maggiori dettagli sulla segnalazione..."
        maxLength={TICKET_DESCRIPTION_MAX}
        minLength={TICKET_DESCRIPTION_MIN}
        rows={5}
        onChange={(e) => {
          onDescriptionChange(e.target.value);
        }}
        required
        validator={validators.minLength(TICKET_DESCRIPTION_MIN)}
      />

      <ComboSelect
        label="Categoria"
        required
        value={category}
        onChange={onCategoryChange}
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
        value={priority}
        onChange={onPriorityChange}
        options={[
          { value: 'bassa', label: 'Bassa' },
          { value: 'media', label: 'Media' },
          { value: 'alta', label: 'Alta' },
        ]}
      />

      <TextField label="Immobile" type="text" value={buildingName} disabled />

      <AttachmentsField files={files} onChange={onFilesChange} />
    </>
  );
}

export function NoBuildingAlert(): ReactElement {
  return (
    <Alert className="max-w-2xl">
      <Building2 className="h-4 w-4" />
      <AlertDescription>
        Nessun immobile associato al tuo profilo. Contatta l&apos;amministratore per essere associato a un immobile.
      </AlertDescription>
    </Alert>
  );
}
