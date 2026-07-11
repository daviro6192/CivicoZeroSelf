'use client';

import { type ReactElement, useRef, type ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FilePickerProps {
  accept?: string;
  multiple?: boolean;
  onChange?: (files: FileList | null) => void;
  buttonLabel?: string;
  emptyLabel?: string;
  fileName?: string;
  id?: string;
}

export function FilePicker({
  accept,
  multiple = false,
  onChange,
  buttonLabel = 'Scegli file',
  emptyLabel = 'Nessun file selezionato',
  fileName,
  id,
}: FilePickerProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick(): void {
    inputRef.current?.click();
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>): void {
    onChange?.(e.target.files);
  }

  return (
    <div className="flex items-center gap-3">
      <Button type="button" variant="default" size="sm" onClick={handleClick}>
        <Upload className="h-4 w-4 mr-2" />
        {buttonLabel}
      </Button>
      <span className="text-sm text-muted-foreground truncate">{fileName ?? emptyLabel}</span>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
        id={id}
      />
    </div>
  );
}
