import { type ReactElement } from 'react';
import { Search, X, Paperclip, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComboSelect } from '@/components/ui/combo-select';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
import {
  COMMUNICATION_SUBJECT_MAX,
  COMMUNICATION_SUBJECT_MIN,
  COMMUNICATION_BODY_MIN,
  validators,
} from '@/lib/validators';
export interface Condomino {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface BuildingOption {
  id: string;
  name: string;
}

interface PickerPagination {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
  search: string;
  setSearch: (s: string) => void;
  setPage: (p: number) => void;
}

interface RecipientPickerProps {
  buildingId: string;
  buildings: BuildingOption[];
  onBuildingChange: (v: string) => void;
  available: Condomino[];
  selected: Condomino[];
  pagination: PickerPagination;
  onAddOne: (c: Condomino) => void;
  onRemoveOne: (id: string) => void;
  onAddAllOnPage: () => void;
  onRemoveAll: () => void;
}

export function RecipientPicker({
  buildingId,
  buildings,
  onBuildingChange,
  available,
  selected,
  pagination,
  onAddOne,
  onRemoveOne,
  onAddAllOnPage,
  onRemoveAll,
}: RecipientPickerProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Destinatari</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ComboSelect
          label="Filtra per immobile"
          value={buildingId || 'all'}
          onChange={onBuildingChange}
          options={[
            { value: 'all', label: 'Tutti gli immobili' },
            ...buildings.map((b) => ({ value: b.id, label: b.name })),
          ]}
          searchable
          placeholder="Seleziona"
        />
        <AvailableList
          available={available}
          search={pagination.search}
          onSearchChange={pagination.setSearch}
          onAddOne={onAddOne}
          onAddAllOnPage={onAddAllOnPage}
        />
        <PaginationControls
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrev={pagination.hasPrev}
          onPageChange={pagination.setPage}
        />
        <SelectedList selected={selected} onRemoveOne={onRemoveOne} onRemoveAll={onRemoveAll} />
      </CardContent>
    </Card>
  );
}

interface AvailableListProps {
  available: Condomino[];
  search: string;
  onSearchChange: (v: string) => void;
  onAddOne: (c: Condomino) => void;
  onAddAllOnPage: () => void;
}

function AvailableList({
  available,
  search,
  onSearchChange,
  onAddOne,
  onAddAllOnPage,
}: AvailableListProps): ReactElement {
  return (
    <div className="border rounded-xl overflow-hidden">
      <div className="bg-muted px-3 py-2 border-b flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase">Disponibili in pagina</span>
        <button type="button" onClick={onAddAllOnPage} className="text-xs font-medium text-primary hover:underline">
          Aggiungi tutti
        </button>
      </div>
      <div className="px-3 py-2 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            className="w-full h-8 pl-8 pr-3 text-sm rounded-lg border focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Cerca..."
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
            }}
          />
        </div>
      </div>
      <div className="max-h-52 overflow-y-auto">
        {available.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">Nessun condomino disponibile</p>
        ) : (
          available.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                onAddOne(c);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 hover:bg-primary/5 transition-colors text-left"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">
                  {c.firstName} {c.lastName}
                </p>
                <p className="text-xs text-muted-foreground truncate">{c.email}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

interface SelectedListProps {
  selected: Condomino[];
  onRemoveOne: (id: string) => void;
  onRemoveAll: () => void;
}

function SelectedList({ selected, onRemoveOne, onRemoveAll }: SelectedListProps): ReactElement {
  return (
    <div className="border border-primary/20 rounded-xl overflow-hidden bg-primary/[0.02]">
      <div className="bg-primary/5 px-3 py-2 border-b border-primary/20 flex items-center justify-between">
        <span className="text-xs font-semibold text-primary uppercase">Selezionati ({selected.length})</span>
        {selected.length > 0 && (
          <button type="button" onClick={onRemoveAll} className="text-xs font-medium text-destructive hover:underline">
            Rimuovi tutti
          </button>
        )}
      </div>
      <div className="max-h-52 overflow-y-auto">
        {selected.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">Nessun destinatario</p>
        ) : (
          selected.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                onRemoveOne(c.id);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 hover:bg-destructive/5 transition-colors text-left group"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">
                  {c.firstName} {c.lastName}
                </p>
                <p className="text-xs text-muted-foreground truncate">{c.email}</p>
              </div>
              <X className="h-3.5 w-3.5 text-muted-foreground group-hover:text-destructive flex-shrink-0" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}

interface AttachmentsCardProps {
  files: File[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
  hint?: string;
}

const ATTACHMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png';
const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export function AttachmentsCard({ files, onAdd, onRemove, disabled, hint }: AttachmentsCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-4 w-4" />
          Allegati
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        <label
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${
            disabled
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer'
          }`}
        >
          <Paperclip className="h-4 w-4" />
          Aggiungi allegato
          <input
            type="file"
            accept={ATTACHMENT_ACCEPT}
            multiple
            disabled={disabled}
            className="hidden"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              const valid = picked.filter((f) => f.size <= ATTACHMENT_MAX_BYTES);
              onAdd(valid);
              e.target.value = '';
            }}
          />
        </label>
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((file, i) => (
              <div
                key={`${file.name}-${String(i)}`}
                className="flex items-center gap-3 border rounded-xl px-3 py-2 bg-background"
              >
                <FileText className="h-4 w-4 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRemove(i);
                  }}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  aria-label="Rimuovi allegato"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface MessageContentCardProps {
  subject: string;
  onSubjectChange: (v: string) => void;
  body: string;
  onBodyChange: (v: string) => void;
}

export function MessageContentCard({
  subject,
  onSubjectChange,
  body,
  onBodyChange,
}: MessageContentCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Contenuto</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <TextField
          label="Oggetto"
          value={subject}
          onChange={(e) => {
            onSubjectChange(e.target.value);
          }}
          placeholder="Oggetto della comunicazione"
          minLength={COMMUNICATION_SUBJECT_MIN}
          maxLength={COMMUNICATION_SUBJECT_MAX}
          required
          validator={validators.minLength(COMMUNICATION_SUBJECT_MIN)}
        />
        <div>
          <TextareaField
            label="Messaggio"
            value={body}
            placeholder="Scrivi il contenuto della comunicazione..."
            minLength={COMMUNICATION_BODY_MIN}
            onChange={(e) => {
              onBodyChange(e.target.value);
            }}
            textareaClassName="min-h-[250px]"
            validator={validators.minLength(COMMUNICATION_BODY_MIN)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
