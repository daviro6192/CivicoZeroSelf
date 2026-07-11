'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode, type ReactElement } from 'react';
import { Loader2 } from 'lucide-react';
import type { MyBuildingDto } from '@civicozero/shared';
import { api, setCurrentBuildingId, CONNECT_BUILDING_STORAGE_KEY } from '@/lib/api-client';
import { useAuth } from '@/context/auth-context';

interface CurrentBuildingState {
  buildings: MyBuildingDto[];
  currentId: string | null;
  switchBuilding: (id: string) => void;
}

const CurrentBuildingContext = createContext<CurrentBuildingState>({
  buildings: [],
  currentId: null,
  switchBuilding: () => {},
});

function resolveInitial(buildings: MyBuildingDto[]): string | null {
  const stored = typeof window !== 'undefined' ? localStorage.getItem(CONNECT_BUILDING_STORAGE_KEY) : null;
  const valid = stored !== null && buildings.some((b) => b.buildingId === stored);
  return valid ? stored : (buildings[0]?.buildingId ?? null);
}

// Loads the condomino's buildings and applies the current selection to the api-client
// before any child page fetches. Children are not rendered until the choice is applied,
// so pages never fetch data for the wrong building.
export function CurrentBuildingProvider({ children }: { children: ReactNode }): ReactElement {
  const { user, isLoading } = useAuth();
  const [buildings, setBuildings] = useState<MyBuildingDto[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (user?.role !== 'condomino') {
      setReady(true);
      return;
    }
    let active = true;
    void api<MyBuildingDto[]>('/auth/me/buildings')
      .then((list) => {
        if (!active) {
          return;
        }
        const chosen = resolveInitial(list);
        setBuildings(list);
        setCurrentId(chosen);
        setCurrentBuildingId(chosen);
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });
    return (): void => {
      active = false;
    };
  }, [isLoading, user?.role]);

  const switchBuilding = useCallback((id: string): void => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(CONNECT_BUILDING_STORAGE_KEY, id);
    }
    setCurrentBuildingId(id);
    // Full reload so every page re-fetches with the new building header.
    window.location.reload();
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <CurrentBuildingContext.Provider value={{ buildings, currentId, switchBuilding }}>
      {children}
    </CurrentBuildingContext.Provider>
  );
}

export function useCurrentBuilding(): CurrentBuildingState {
  return useContext(CurrentBuildingContext);
}
