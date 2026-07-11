'use client';

import { type ChangeEvent, type DragEvent, type ReactElement, useRef, useState } from 'react';
import { Download, FileText, Loader2, Paperclip, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiDownload } from '@/lib/api-client';

export interface TicketMessageAttachment {
  id: string;
  documentId: string;
  name: string;
  mimeType: string;
  size: number;
  addedAt: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface MessageAttachmentsViewProps {
  attachments: TicketMessageAttachment[];
}

export function MessageAttachmentsView({ attachments }: MessageAttachmentsViewProps): ReactElement | null {
  if (attachments.length === 0) {
    return null;
  }

  async function handleDownload(att: TicketMessageAttachment): Promise<void> {
    await apiDownload(`/documents/${att.documentId}/download`, att.name);
  }

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      {attachments.map((att) => (
        <button
          type="button"
          key={att.id}
          onClick={() => {
            void handleDownload(att);
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-background hover:bg-muted/40 transition-colors text-left"
        >
          <FileText className="h-4 w-4 text-primary flex-shrink-0" aria-hidden />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{att.name}</p>
            <p className="text-[10px] text-muted-foreground">{formatSize(att.size)}</p>
          </div>
          <Download className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" aria-hidden />
        </button>
      ))}
    </div>
  );
}

interface AttachmentsPickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  accept?: string;
  maxSizeMb?: number;
}

const DEFAULT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';

interface PendingFilesListProps {
  files: File[];
  onRemove: (idx: number) => void;
}

function PendingFilesList({ files, onRemove }: PendingFilesListProps): ReactElement | null {
  if (files.length === 0) {
    return null;
  }
  return (
    <ul className="space-y-1.5">
      {files.map((file, i) => (
        <li
          key={`${file.name}-${String(i)}`}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-md border bg-muted/40 text-xs"
        >
          <FileText className="h-3.5 w-3.5 text-primary flex-shrink-0" aria-hidden />
          <span className="flex-1 min-w-0 truncate">{file.name}</span>
          <span className="text-muted-foreground">{formatSize(file.size)}</span>
          <button
            type="button"
            onClick={() => {
              onRemove(i);
            }}
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Rimuovi ${file.name}`}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AttachmentsPicker({
  files,
  onChange,
  disabled,
  accept = DEFAULT_ACCEPT,
  maxSizeMb = 10,
}: AttachmentsPickerProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const maxBytes = maxSizeMb * 1024 * 1024;

  function addFiles(incoming: File[]): void {
    const valid = incoming.filter((f) => f.size <= maxBytes);
    if (valid.length === 0) {
      return;
    }
    onChange([...files, ...valid]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragging(false);
    if (disabled) {
      return;
    }
    addFiles(Array.from(e.dataTransfer.files));
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>): void {
    addFiles(Array.from(e.target.files ?? []));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  function removeFile(idx: number): void {
    onChange(files.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) {
            setDragging(true);
          }
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          'flex items-center justify-between gap-3 border border-dashed rounded-lg px-3 py-2 transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30',
          disabled && 'opacity-50 pointer-events-none',
        )}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
          <Paperclip className="h-4 w-4 flex-shrink-0" aria-hidden />
          <span className="truncate">Trascina file o clicca Allega (max {String(maxSizeMb)} MB)</span>
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border bg-background hover:bg-muted cursor-pointer">
          <Upload className="h-3.5 w-3.5" aria-hidden />
          Allega
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple
            disabled={disabled}
            onChange={handleChange}
            className="hidden"
          />
        </label>
      </div>
      <PendingFilesList files={files} onRemove={removeFile} />
    </div>
  );
}

interface UploadStatus {
  uploading: boolean;
  errors: string[];
}

export function UploadInProgressBadge({ status }: { status: UploadStatus }): ReactElement | null {
  if (!status.uploading && status.errors.length === 0) {
    return null;
  }
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
      {status.uploading && (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          <span>Caricamento allegati in corso...</span>
        </>
      )}
      {status.errors.length > 0 && <span className="text-destructive">Errore: {status.errors.join(', ')}</span>}
    </div>
  );
}
