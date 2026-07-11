'use client';

import { type ReactElement, use, useState, useEffect, useCallback } from 'react';
import { StatusBadge } from '@/components/shared/status-badge';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';
import { AssemblyInfoCard, ParticipantsCard, ResolutionsCard, RsvpCard } from './_components';

interface Props {
  params: Promise<{ id: string }>;
}

export default function AssemblyDetailPage({ params }: Props): ReactElement {
  const { id } = use(params);
  const [assembly, setAssembly] = useState<AssemblyResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const a = await api<AssemblyResponseDto>(`/assemblies/${id}`);
      setAssembly(a);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }

  if (!assembly) {
    return (
      <div className="space-y-8">
        <PageHeader title="Assemblea non trovata" />
        <p className="text-lg text-muted-foreground">L&apos;assemblea richiesta non esiste.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={assembly.title}
        description={assembly.buildingName}
        breadcrumbs={[{ label: 'Assemblee', href: '/connect/assemblee' }, { label: assembly.title }]}
        actions={<StatusBadge status={assembly.status} />}
      />

      <RsvpCard
        assemblyId={assembly.id}
        status={assembly.status}
        participants={assembly.participants ?? []}
        onSubmitted={() => {
          void load();
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AssemblyInfoCard assembly={assembly} />
        <ParticipantsCard participants={assembly.participants ?? []} />
      </div>

      {(assembly.resolutions ?? []).length > 0 && <ResolutionsCard resolutions={assembly.resolutions ?? []} />}
    </div>
  );
}
