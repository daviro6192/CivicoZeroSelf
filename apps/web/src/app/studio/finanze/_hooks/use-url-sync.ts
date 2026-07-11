'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

export const VALID_TABS = [
  'movimenti',
  'contabilita',
  'fatture',
  'rate',
  'preventivi',
  'rendiconto',
  'note-credito',
  'f24',
  'fiscale',
] as const;
export type TabId = (typeof VALID_TABS)[number];

export function isValidTab(t: string): t is TabId {
  return (VALID_TABS as readonly string[]).includes(t);
}

export function useUrlSync(selectedBuilding: string, activeTab: string, urlBuildingId: string, urlTab: string): void {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    const buildingMatches = urlBuildingId === selectedBuilding;
    const tabMatches = urlTab === activeTab;
    if ((!selectedBuilding && !activeTab) || (buildingMatches && tabMatches)) {
      return;
    }
    const next = new URLSearchParams(params.toString());
    if (selectedBuilding) {
      next.set('buildingId', selectedBuilding);
    }
    if (activeTab) {
      next.set('tab', activeTab);
    }
    router.replace(`${pathname}?${next.toString()}`);
  }, [selectedBuilding, activeTab, urlBuildingId, urlTab, params, pathname, router]);
}
