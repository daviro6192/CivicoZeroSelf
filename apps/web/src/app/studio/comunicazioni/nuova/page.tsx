'use client';

import { type ReactElement, useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { COMMUNICATION_BODY_MIN, COMMUNICATION_SUBJECT_MIN } from '@/lib/validators';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { RecipientPicker, MessageContentCard, AttachmentsCard, type Condomino } from './_components';
import { buildPayloadWithAttachments, type CommunicationPayload } from './_helpers';

interface CondominiFilters extends Record<string, string | undefined> {
  buildingId: string;
}

function ActionsBar({
  selectedCount,
  saving,
  contentValid,
  onCancel,
  onSaveDraft,
  onSend,
}: {
  selectedCount: number;
  saving: boolean;
  contentValid: boolean;
  onCancel: () => void;
  onSaveDraft: () => void;
  onSend: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col-reverse gap-3 pb-8 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="outline" onClick={onCancel} disabled={saving} className="w-full sm:w-auto">
        Annulla
      </Button>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button variant="outline" onClick={onSaveDraft} disabled={saving || !contentValid} className="w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          Salva Bozza
        </Button>
        <Button disabled={selectedCount === 0 || saving || !contentValid} onClick={onSend} className="w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Invia a {selectedCount} destinatari
        </Button>
      </div>
    </div>
  );
}

interface SelectionState {
  selectedMap: Map<string, Condomino>;
  selected: Condomino[];
  addOne: (c: Condomino) => void;
  removeOne: (id: string) => void;
  addMany: (cs: Condomino[]) => void;
  reset: () => void;
}

function useSelection(): SelectionState {
  const [selectedMap, setSelectedMap] = useState<Map<string, Condomino>>(() => new Map<string, Condomino>());
  const selected = useMemo<Condomino[]>(() => Array.from(selectedMap.values()), [selectedMap]);
  const addOne = (c: Condomino): void => {
    setSelectedMap((prev) => {
      const next = new Map<string, Condomino>(prev);
      next.set(c.id, c);
      return next;
    });
  };
  const removeOne = (id: string): void => {
    setSelectedMap((prev) => {
      const next = new Map<string, Condomino>(prev);
      next.delete(id);
      return next;
    });
  };
  const addMany = (cs: Condomino[]): void => {
    setSelectedMap((prev) => {
      const next = new Map<string, Condomino>(prev);
      for (const c of cs) {
        next.set(c.id, c);
      }
      return next;
    });
  };
  const reset = (): void => {
    setSelectedMap(new Map<string, Condomino>());
  };
  return { selectedMap, selected, addOne, removeOne, addMany, reset };
}

function useCondominiPicker(buildingId: string): {
  data: Condomino[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  search: string;
  setSearch: (s: string) => void;
  setPage: (p: number) => void;
} {
  const q = usePaginatedQuery<Condomino, CondominiFilters>({
    endpoint: '/condomini',
    initialFilters: { buildingId: 'all' },
    errorMessage: 'Errore nel caricamento dei condomini',
  });
  const currentBuildingFilter = q.filters.buildingId;
  const setFilter = q.setFilter;
  useEffect(() => {
    const desired = buildingId || 'all';
    if (currentBuildingFilter !== desired) {
      setFilter('buildingId', desired);
    }
  }, [buildingId, currentBuildingFilter, setFilter]);
  return {
    data: q.data,
    page: q.page,
    limit: q.limit,
    total: q.total,
    totalPages: q.totalPages,
    hasNext: q.hasNext,
    hasPrev: q.hasPrev,
    search: q.search,
    setSearch: q.setSearch,
    setPage: q.setPage,
  };
}

function useCommunicationSubmit(
  getPayload: () => CommunicationPayload,
  attachments: File[],
  onDone: () => void,
): { saving: boolean; saveDraft: () => void; sendNow: () => void } {
  const [saving, setSaving] = useState(false);

  const saveDraft = useCallback((): void => {
    setSaving(true);
    buildPayloadWithAttachments(getPayload(), attachments)
      .then((payload) =>
        api<{ id: string }>('/communications', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      )
      .then(() => {
        toast.success('Bozza salvata');
        onDone();
      })
      .catch(() => {
        // listener globale gestisce
      })
      .finally(() => {
        setSaving(false);
      });
  }, [getPayload, attachments, onDone]);

  const sendNow = useCallback((): void => {
    setSaving(true);
    buildPayloadWithAttachments(getPayload(), attachments)
      .then((payload) =>
        api<{ id: string }>('/communications', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      )
      .then((created) => api(`/communications/${created.id}/approve-send`, { method: 'PATCH' }))
      .then(() => {
        toast.success('Comunicazione inviata');
        onDone();
      })
      .catch(() => {
        // listener globale gestisce
      })
      .finally(() => {
        setSaving(false);
      });
  }, [getPayload, attachments, onDone]);

  return { saving, saveDraft, sendNow };
}

function useAttachments(): { files: File[]; add: (files: File[]) => void; remove: (index: number) => void } {
  const [files, setFiles] = useState<File[]>([]);
  const add = useCallback((added: File[]) => {
    setFiles((prev) => [...prev, ...added]);
  }, []);
  const remove = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);
  return { files, add, remove };
}

export default function CommunicationCreatePage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const [buildingId, setBuildingId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const attach = useAttachments();
  const selection = useSelection();
  const picker = useCondominiPicker(buildingId);

  const available = useMemo(
    () => picker.data.filter((c) => !selection.selectedMap.has(c.id)),
    [picker.data, selection.selectedMap],
  );

  const getPayload = useCallback(
    (): CommunicationPayload => ({
      subject,
      body,
      buildingId,
      recipientIds: selection.selected.map((c) => c.id),
    }),
    [subject, body, buildingId, selection.selected],
  );

  const onDone = useCallback(() => {
    router.push('/studio/comunicazioni');
  }, [router]);

  const { saving, saveDraft, sendNow } = useCommunicationSubmit(getPayload, attach.files, onDone);

  const contentValid =
    subject.trim().length >= COMMUNICATION_SUBJECT_MIN && body.trim().length >= COMMUNICATION_BODY_MIN;

  return (
    <div>
      <PageHeader
        title="Nuova Comunicazione"
        breadcrumbs={[{ label: 'Comunicazioni', href: '/studio/comunicazioni' }, { label: 'Nuova' }]}
      />
      <div className="max-w-4xl mx-auto space-y-6">
        <RecipientPicker
          buildingId={buildingId}
          buildings={buildings}
          onBuildingChange={(v) => {
            setBuildingId(v === 'all' ? '' : v);
            selection.reset();
          }}
          available={available}
          selected={selection.selected}
          pagination={picker}
          onAddOne={selection.addOne}
          onRemoveOne={selection.removeOne}
          onAddAllOnPage={() => {
            selection.addMany(available);
          }}
          onRemoveAll={selection.reset}
        />

        <MessageContentCard subject={subject} onSubjectChange={setSubject} body={body} onBodyChange={setBody} />

        <AttachmentsCard
          files={attach.files}
          onAdd={attach.add}
          onRemove={attach.remove}
          disabled={!buildingId}
          hint={
            buildingId ? 'Massimo 10 MB per file' : 'Seleziona un immobile dal filtro destinatari per allegare file'
          }
        />

        <ActionsBar
          selectedCount={selection.selectedMap.size}
          saving={saving}
          contentValid={contentValid}
          onCancel={onDone}
          onSaveDraft={saveDraft}
          onSend={sendNow}
        />
      </div>
    </div>
  );
}
