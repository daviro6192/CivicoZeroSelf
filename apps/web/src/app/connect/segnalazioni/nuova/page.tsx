'use client';

import { type ReactElement, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { api } from '@/lib/api-client';
import { TICKET_DESCRIPTION_MIN, TICKET_TITLE_MIN } from '@/lib/validators';
import { toast } from 'sonner';
import { ReportFormFields, NoBuildingAlert } from './_components';

interface ReportState {
  title: string;
  description: string;
  category: string;
  priority: string;
  files: File[];
}

function isReportValid(s: ReportState, myBuilding: { id: string; name: string } | null): boolean {
  return (
    s.title.trim().length >= TICKET_TITLE_MIN &&
    s.description.trim().length >= TICKET_DESCRIPTION_MIN &&
    s.category !== '' &&
    myBuilding !== null
  );
}

async function submitReport(state: ReportState, buildingId: string): Promise<void> {
  const created = await api<{ id: string }>('/tickets', {
    method: 'POST',
    body: JSON.stringify({
      title: state.title.trim(),
      description: state.description.trim(),
      category: state.category,
      priority: state.priority,
      buildingId,
    }),
  });
  for (const file of state.files) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name);
    await api(`/tickets/${created.id}/attachments/upload`, { method: 'POST', body: fd });
  }
}

function ReportFormCard({
  state,
  setState,
  saving,
  isValid,
  buildingName,
  onSubmit,
  onCancel,
}: {
  state: ReportState;
  setState: (next: ReportState) => void;
  saving: boolean;
  isValid: boolean;
  buildingName: string;
  onSubmit: (e: React.SyntheticEvent) => void;
  onCancel: () => void;
}): ReactElement {
  return (
    <Card className="max-w-2xl">
      <CardContent className="pt-6">
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <ReportFormFields
            title={state.title}
            onTitleChange={(v) => {
              setState({ ...state, title: v });
            }}
            description={state.description}
            onDescriptionChange={(v) => {
              setState({ ...state, description: v });
            }}
            category={state.category}
            onCategoryChange={(v) => {
              setState({ ...state, category: v });
            }}
            priority={state.priority}
            onPriorityChange={(v) => {
              setState({ ...state, priority: v });
            }}
            buildingName={buildingName}
            files={state.files}
            onFilesChange={(files) => {
              setState({ ...state, files });
            }}
          />
          <div className="flex items-center gap-4 pt-4">
            <Button type="submit" size="lg" disabled={!isValid || saving}>
              <Send className="h-4 w-4 mr-2" />
              Invia Segnalazione
            </Button>
            <Button type="button" variant="outline" size="lg" onClick={onCancel}>
              Annulla
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function NuovaSegnalazionePage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const myBuilding = buildings[0] ?? null;
  const [state, setState] = useState<ReportState>({
    title: '',
    description: '',
    category: '',
    priority: 'media',
    files: [],
  });
  const [saving, setSaving] = useState(false);
  const isValid = isReportValid(state, myBuilding);

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    if (!myBuilding) {
      return;
    }
    setSaving(true);
    try {
      await submitReport(state, myBuilding.id);
      toast.success('Segnalazione inviata con successo');
      router.push('/connect/segnalazioni');
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Nuova Segnalazione"
        description="Compila il modulo per inviare una segnalazione all'amministratore"
        breadcrumbs={[{ label: 'Segnalazioni', href: '/connect/segnalazioni' }, { label: 'Nuova Segnalazione' }]}
      />
      {!myBuilding && <NoBuildingAlert />}
      <ReportFormCard
        state={state}
        setState={setState}
        saving={saving}
        isValid={isValid}
        buildingName={myBuilding?.name ?? ''}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        onCancel={() => {
          router.push('/connect/segnalazioni');
        }}
      />
    </div>
  );
}
