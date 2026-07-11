'use client';

import { type ReactElement, useRef } from 'react';
import { Paperclip, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface AttachmentsFieldProps {
  files: File[];
  onAdd: (added: File[]) => void;
  onRemove: (index: number) => void;
}

export function AttachmentsField({ files, onAdd, onRemove }: AttachmentsFieldProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <Label htmlFor="tx-attachments">Allegati (opzionali)</Label>
      <input
        ref={inputRef}
        id="tx-attachments"
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const added = e.target.files ? Array.from(e.target.files) : [];
          if (added.length > 0) {
            onAdd(added);
          }
          if (inputRef.current) {
            inputRef.current.value = '';
          }
        }}
      />
      <div className="flex flex-wrap gap-2 items-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            inputRef.current?.click();
          }}
        >
          <Paperclip className="h-4 w-4 mr-2" />
          Aggiungi allegato
        </Button>
        {files.length === 0 && <span className="text-xs text-muted-foreground">Nessun file selezionato</span>}
      </div>
      {files.length > 0 && (
        <ul className="space-y-1">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${String(i)}`}
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <span className="truncate">{f.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => {
                  onRemove(i);
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
