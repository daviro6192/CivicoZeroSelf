'use client';

import { type ReactElement, useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api-client';

interface DocumentMeta {
  id: string;
  name: string;
  type: string;
  size: number;
}

export function ExistingAttachments({ ids }: { ids: string[] }): ReactElement | null {
  const [docs, setDocs] = useState<DocumentMeta[]>([]);

  useEffect(() => {
    if (ids.length === 0) {
      setDocs([]);
      return;
    }
    let cancelled = false;
    void Promise.all(ids.map((id) => api<DocumentMeta>(`/documents/${id}`).catch(() => null))).then((res) => {
      if (!cancelled) {
        setDocs(res.filter((d): d is DocumentMeta => d !== null));
      }
    });
    return (): void => {
      cancelled = true;
    };
  }, [ids]);

  if (ids.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <Label>Allegati</Label>
      <ul className="space-y-1">
        {docs.map((d) => (
          <li
            key={d.id}
            className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/40"
          >
            <Link href={`/studio/documenti/${d.id}`} className="flex items-center gap-2 text-primary hover:underline">
              <FileText className="h-4 w-4 shrink-0" />
              <span className="truncate">{d.name}</span>
            </Link>
            <span className="text-xs font-mono text-muted-foreground shrink-0">{Math.round(d.size / 1024)} KB</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
