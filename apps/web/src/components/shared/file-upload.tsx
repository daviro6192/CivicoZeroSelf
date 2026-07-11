'use client';

import { type ReactElement, useState, type DragEvent, type ChangeEvent } from 'react';
import { Upload, FileText, X, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  accept?: string;
  label?: string;
  onUpload?: (files: File[]) => void;
  onChange?: (files: File[]) => void;
  multiple?: boolean;
  className?: string;
}

export function FileUpload({
  accept,
  label = 'Carica file',
  onUpload,
  onChange,
  multiple = false,
  className,
}: FileUploadProps): ReactElement {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  function updateFiles(next: File[]): void {
    setFiles(next);
    onChange?.(next);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    updateFiles([...files, ...dropped]);
    onUpload?.(dropped);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>): void {
    const selected = Array.from(e.target.files ?? []);
    updateFiles([...files, ...selected]);
    onUpload?.(selected);
  }

  function removeFile(idx: number): void {
    updateFiles(files.filter((_, i) => i !== idx));
  }

  return (
    <div className={className}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          'border-2 border-dashed rounded-2xl p-8 text-center transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-muted-foreground/40',
        )}
      >
        <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground mb-1">{label}</p>
        <p className="text-xs text-muted-foreground/70 mb-4">Trascina i file qui oppure</p>
        <label className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-xl cursor-pointer hover:bg-primary/90 transition-colors">
          <Upload className="h-4 w-4" />
          Sfoglia
          <input type="file" accept={accept} multiple={multiple} onChange={handleChange} className="hidden" />
        </label>
      </div>

      {files.length > 0 && <SelectedFileList files={files} onRemove={removeFile} />}
    </div>
  );
}

function SelectedFileList({ files, onRemove }: { files: File[]; onRemove: (idx: number) => void }): ReactElement {
  return (
    <div className="mt-4 space-y-2">
      {files.map((file, i) => (
        <div
          key={`${file.name}-${String(i)}`}
          className="flex items-center gap-3 bg-background border rounded-xl px-4 py-3"
        >
          <FileText className="h-5 w-5 text-primary flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />
          <button
            type="button"
            onClick={() => {
              onRemove(i);
            }}
            className="text-muted-foreground hover:text-destructive transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
