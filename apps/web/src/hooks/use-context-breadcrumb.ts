'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import type { BuildingResponseDto } from '@civicozero/shared/dto/buildings';

export interface BreadcrumbCrumb {
  label: string;
  href?: string;
}

export function useContextBreadcrumbPrefix(): BreadcrumbCrumb[] | null {
  const params = useSearchParams();
  const buildingId = params.get('fromBuilding');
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
