'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';

export interface TicketStat {
  id: string;
  title: string;
  category: string;
  status: 'aperto' | 'in_lavorazione' | 'risolto' | 'completato';
  priority: 'alta' | 'media' | 'bassa';
  buildingId: string;
  condominoId: string;
  createdAt: string;
}

export interface MaintenanceStat {
  id: string;
  title: string;
  category: string;
  status: 'in_attesa' | 'programmata' | 'in_corso' | 'completato';
  priority: 'alta' | 'media' | 'bassa';
  cost?: number;
  scheduledDate?: string;
  buildingId: string;
}

export interface DelinquencyStat {
  id: string;
  buildingId: string;
  condominoId: string;
  totalOwed: number;
  status: string;
}

interface PaginatedResponse<T> {
  data: T[];
}

interface BuildingRelatedData {
  bDel: DelinquencyStat[];
  openTk: TicketStat[];
  actMa: MaintenanceStat[];
}

const EMPTY: BuildingRelatedData = { bDel: [], openTk: [], actMa: [] };

export function useBuildingRelatedData(buildingId: string): BuildingRelatedData {
  const [data, setData] = useState(EMPTY);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const empty = { data: [] };
        const [tkRes, maRes, delRes] = await Promise.all([
          api<PaginatedResponse<TicketStat>>(`/tickets?buildingId=${buildingId}&limit=100`, {
            silent: true,
          }).catch(() => empty),
          api<PaginatedResponse<MaintenanceStat>>(`/maintenances?buildingId=${buildingId}&limit=100`, {
            silent: true,
          }).catch(() => empty),
          api<PaginatedResponse<DelinquencyStat>>(`/buildings/${buildingId}/delinquencies?limit=100`, {
            silent: true,
          }).catch(() => empty),
        ]);
        if (!cancelled) {
          const tickets = tkRes.data as TicketStat[];
          const maintenances = maRes.data as MaintenanceStat[];
          setData({
            openTk: tickets.filter((t) => t.status === 'aperto' || t.status === 'in_lavorazione'),
            actMa: maintenances.filter(
              (m) => m.status === 'in_attesa' || m.status === 'programmata' || m.status === 'in_corso',
            ),
            bDel: delRes.data as DelinquencyStat[],
          });
        }
      } catch {
        if (!cancelled) {
          toast.error("Errore nel caricamento dei dati dell'immobile");
        }
      }
    };
    void load();
    return (): void => {
      cancelled = true;
    };
  }, [buildingId]);

  return data;
}
