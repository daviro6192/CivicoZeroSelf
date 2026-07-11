'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import type { BuildingResponseDto } from '@civicozero/shared/dto/buildings';
import type { BreadcrumbCrumb } from '@/hooks/use-context-breadcrumb';
import { CondominoDetailView } from '@/app/studio/condomini/[id]/_view';

function useBuildingBreadcrumbPrefix(buildingId: string): BreadcrumbCrumb[] | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!buildingId) {
      setName(null);
      return;
    }
    api<BuildingResponseDto>(`/buildings/${buildingId}`)
      .then((b) => {
        setName(b.name);
      })
      .catch(() => {
        setName(null);
      });
  }, [buildingId]);
  if (!buildingId || !name) {
    return null;
  }
  return [
    { label: 'Immobili', href: '/studio/immobili' },
    { label: name, href: `/studio/immobili/${buildingId}` },
  ];
}

export default function NestedCondominoDetailPage(): ReactElement {
  const params = useParams();
  const buildingId = params.id as string;
  const condominoId = params.condominoId as string;
  const ctxPrefix = useBuildingBreadcrumbPrefix(buildingId);

  return <CondominoDetailView condominoId={condominoId} ctxPrefix={ctxPrefix} />;
}
