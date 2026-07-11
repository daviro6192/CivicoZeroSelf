'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Users, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { api } from '@/lib/api-client';
import { ConvocataSection } from './_components';
import { BozzaSection } from './bozza-section';
import { ConclusaSection } from './conclusa-section';
import { InCorsoSection } from './in-corso-section';
import { TerminaleSection } from './terminale-section';

interface AssemblyApi {
  id: string;
  title: string;
  buildingId: string;
  buildingName: string;
  type: string;
  status: string;
  date: string;
  time: string;
  endTime?: string;
  location: string;
  firstCall?: string;
  secondCall?: string;
  totalMillesimi: number;
  presentMillesimi: number;
  quorumRequired: number;
  quorumReached: boolean;
  presidentId?: string;
  secretaryId?: string;
  estimatedPresentMillesimi?: number;
  estimatedPresentHeads?: number;
  participants?: {
    id: string;
    condominoId: string;
    condominoName: string;
    millesimi: number;
    present: boolean;
    delegation?: string;
    rsvpStatus: string;
  }[];
  resolutions?: {
    id: string;
    assemblyId: string;
    title: string;
    description?: string;
    majorityType: string;
    approved: boolean;
    votesFor: number;
    votesAgainst: number;
  }[];
  agendaItems?: {
    id: string;
    title: string;
    description?: string;
    discussion?: string;
    order: number;
  }[];
  createdAt: string;
}

async function handleAction(assemblyId: string, action: string): Promise<void> {
  if (action === 'convoke') {
    await api(`/assemblies/${assemblyId}/convoke`, { method: 'POST' });
    toast.success('Assemblea convocata e convocazioni inviate ai partecipanti');
  } else if (action === 'start') {
    const result = await api<{ status: string; convocation?: string }>(`/assemblies/${assemblyId}/start`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (result.status === 'deserta') {
      toast.warning('Quorum non raggiunto: assemblea andata deserta');
    } else {
      const conv = result.convocation === 'second' ? 'II' : 'I';
      toast.success(`Sessione aperta in ${conv} convocazione`);
    }
  } else if (action === 'cancel') {
    await api(`/assemblies/${assemblyId}/cancel`, { method: 'POST' });
    toast.success('Assemblea annullata');
  }
}

interface CondominoView {
  id: string;
  firstName: string;
  lastName: string;
  millesimi: number;
}

function extractCondomini(assembly: AssemblyApi): CondominoView[] {
  return (assembly.participants ?? []).map((p) => {
    const parts = p.condominoName.split(' ');
    return {
      id: p.condominoId,
      firstName: parts[0] ?? '',
      lastName: parts.slice(1).join(' '),
      millesimi: p.millesimi,
    };
  });
}

export default function AssemblyDetailPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [assembly, setAssembly] = useState<AssemblyApi | null>(null);
  const [loading, setLoading] = useState(true);
  const ctxPrefix = useContextBreadcrumbPrefix();

  // silent refresh after actions: no full-page spinner so open textareas, scroll and focus survive
  const reload = useCallback(async () => {
    try {
      setAssembly(await api<AssemblyApi>(`/assemblies/${params.id}`));
    } catch {
      /* api errors already toasted by the global listener */
    }
  }, [params.id]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await reload();
    } finally {
      setLoading(false);
    }
  }, [reload]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAction = async (action: string): Promise<void> => {
    try {
      await handleAction(params.id, action);
      void reload();
    } catch {
      /* api errors already toasted by the global listener */
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!assembly) {
    return (
      <EmptyState
        icon={Users}
        title="Assemblea non trovata"
        actionLabel="Torna alle assemblee"
        onAction={() => {
          router.push('/studio/assemblee');
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={assembly.title}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: assembly.title }]
            : [{ label: 'Assemblee', href: '/studio/assemblee' }, { label: assembly.title }]
        }
        actions={<StatusBadge status={assembly.status} />}
      />
      <StatusSection
        assembly={assembly}
        onAction={(a) => {
          void onAction(a);
        }}
        onReload={() => {
          void reload();
        }}
      />
    </div>
  );
}

function StatusSection({
  assembly,
  onAction,
  onReload,
}: {
  assembly: AssemblyApi;
  onAction: (action: string) => void;
  onReload: () => void;
}): ReactElement | null {
  if (assembly.status === 'conclusa') {
    return <ConclusaSection assembly={assembly as never} />;
  }
  if (assembly.status === 'in_corso') {
    return <InCorsoSection assembly={assembly} onReload={onReload} />;
  }
  if (assembly.status === 'convocata') {
    return (
      <ConvocataSection
        assembly={assembly}
        condomini={extractCondomini(assembly)}
        onAction={onAction}
        onReload={onReload}
      />
    );
  }
  if (assembly.status === 'bozza') {
    return <BozzaSection assembly={assembly} onAction={onAction} onReload={onReload} />;
  }
  if (assembly.status === 'annullata' || assembly.status === 'deserta') {
    return <TerminaleSection assembly={assembly} />;
  }
  return null;
}
