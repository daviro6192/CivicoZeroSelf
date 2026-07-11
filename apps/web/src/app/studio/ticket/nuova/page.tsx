'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { TICKET_DESCRIPTION_MIN, TICKET_TITLE_MIN } from '@/lib/validators';
import { TicketCreateForm, type BuildingOption, type CondominoOption, type FormState } from './_components';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function useBuildings(): BuildingOption[] {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  useEffect(() => {
    api<PaginatedResponse<BuildingOption>>('/buildings?limit=100')
      .then((res) => {
        setBuildings(res.data);
      })
      .catch(() => {});
  }, []);
  return buildings;
}

function useCondominiByBuilding(buildingId: string): CondominoOption[] {
  const [items, setItems] = useState<CondominoOption[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setItems([]);
      return;
    }
    api<PaginatedResponse<CondominoOption>>(`/condomini?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setItems(res.data);
      })
      .catch(() => {
        setItems([]);
      });
  }, [buildingId]);
  return items;
}

const INITIAL: FormState = {
  buildingId: '',
  condominoId: '',
  title: '',
  description: '',
  category: '',
  priority: 'media',
};

function isValidForm(f: FormState): boolean {
  return (
    f.buildingId !== '' &&
    f.condominoId !== '' &&
    f.title.trim().length >= TICKET_TITLE_MIN &&
    f.description.trim().length >= TICKET_DESCRIPTION_MIN &&
    f.category !== ''
  );
}

export default function NuovoTicketPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildings();
  const [form, setForm] = useState(INITIAL);
  const condomini = useCondominiByBuilding(form.buildingId);
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((p) => {
      const next = { ...p, [key]: value };
      if (key === 'buildingId') {
        next.condominoId = '';
      }
      return next;
    });
  }

  async function submit(e: React.SyntheticEvent): Promise<void> {
    e.preventDefault();
    if (!isValidForm(form)) {
      return;
    }
    setSaving(true);
    try {
      const created = await api<{ id: string }>('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          buildingId: form.buildingId,
          condominoId: form.condominoId,
          priority: form.priority,
        }),
      });
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('name', file.name);
        await api(`/tickets/${created.id}/attachments/upload`, { method: 'POST', body: fd });
      }
      toast.success('Ticket creato');
      router.push('/studio/ticket');
    } catch {
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nuovo ticket"
        description="Apri un ticket per conto di un condomino"
        breadcrumbs={[{ label: 'Ticket', href: '/studio/ticket' }, { label: 'Nuovo' }]}
      />
      <Card className="max-w-2xl">
        <CardContent className="pt-6">
          <TicketCreateForm
            form={form}
            buildings={buildings}
            condomini={condomini}
            saving={saving}
            valid={isValidForm(form)}
            files={files}
            onFilesChange={setFiles}
            onChange={update}
            onSubmit={(e) => {
              void submit(e);
            }}
            onCancel={() => {
              router.push('/studio/ticket');
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
