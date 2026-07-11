'use client';

import { type ReactElement, useState, useEffect, useRef, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';

export interface DiscussionAgendaItem {
  id: string;
  title: string;
  order: number;
  description?: string;
  discussion?: string;
  addedDuringSession?: boolean;
}

function DiscussionRowHeader({ item, index }: { item: DiscussionAgendaItem; index: number }): ReactElement {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs font-mono text-muted-foreground">{index + 1}.</span>
      <div className="min-w-0">
        <p className="text-sm font-medium break-words">
          {item.title}
          {item.addedDuringSession && (
            <Badge variant="outline" className="ml-2 text-[10px]">
              emerso in seduta
            </Badge>
          )}
        </p>
        {item.description && <p className="text-xs text-muted-foreground break-words">{item.description}</p>}
      </div>
    </div>
  );
}

function AgendaDiscussionRow({
  item,
  assemblyId,
  index,
  onDirty,
}: {
  item: DiscussionAgendaItem;
  assemblyId: string;
  index: number;
  onDirty: (id: string, dirty: boolean) => void;
}): ReactElement {
  const [value, setValue] = useState(item.discussion ?? '');
  const [savedValue, setSavedValue] = useState(item.discussion ?? '');
  const [saving, setSaving] = useState(false);
  const dirty = value !== savedValue;

  useEffect(() => {
    onDirty(item.id, dirty);
    return (): void => {
      onDirty(item.id, false);
    };
  }, [dirty, item.id, onDirty]);

  const save = (opts?: { silent?: boolean }): void => {
    setSaving(true);
    void api(`/assemblies/${assemblyId}/agenda-items/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ discussion: value.trim() || null }),
    })
      .then(() => {
        if (!opts?.silent) {
          toast.success('Discussione salvata');
        }
        setSavedValue(value);
      })
      .catch(() => {})
      .finally(() => {
        setSaving(false);
      });
  };

  return (
    <div className="space-y-2 pb-3 border-b last:border-0">
      <DiscussionRowHeader item={item} index={index} />
      <Textarea
        value={value}
        maxLength={5000}
        placeholder="Discussione e decisioni su questo punto..."
        className="min-h-[70px]"
        onChange={(e) => {
          setValue(e.target.value);
        }}
        onBlur={() => {
          if (dirty && !saving) {
            save({ silent: true });
          }
        }}
      />
      <div className="flex items-center justify-end gap-2">
        {dirty && <span className="text-xs text-amber-600">Modifiche non salvate</span>}
        <Button
          size="sm"
          variant="outline"
          disabled={!dirty || saving}
          onClick={() => {
            save();
          }}
        >
          Salva
        </Button>
      </div>
    </div>
  );
}

export function AgendaDiscussion({
  assemblyId,
  items,
  onDirtyChange,
}: {
  assemblyId: string;
  items: DiscussionAgendaItem[];
  onDirtyChange?: (hasUnsaved: boolean) => void;
}): ReactElement {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const dirtyIds = useRef(new Set<string>());
  const handleDirty = useCallback(
    (id: string, dirty: boolean): void => {
      if (dirty) {
        dirtyIds.current.add(id);
      } else {
        dirtyIds.current.delete(id);
      }
      onDirtyChange?.(dirtyIds.current.size > 0);
    },
    [onDirtyChange],
  );

  if (sorted.length === 0) {
    return <></>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Verbale per punto OdG
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sorted.map((item, i) => (
          <AgendaDiscussionRow key={item.id} item={item} assemblyId={assemblyId} index={i} onDirty={handleDirty} />
        ))}
      </CardContent>
    </Card>
  );
}
