'use client';

import { type ReactElement, use, useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

import type { NotificationResponseDto } from '@civicozero/shared/dto/notifications';
import { BuildingInfoCard, AdminCard, UnitCard, NotificationsCard } from './_components';

interface Props {
  params: Promise<{ id: string }>;
}

interface StudioInfo {
  name: string;
  phone?: string;
  email?: string;
}

interface BuildingData {
  id: string;
  name: string;
  address: string;
  floors: number;
  unitsCount: number;
  iban?: string | null;
  studioId: string;
}

interface UnitData {
  id: string;
  buildingId: string;
  floor: number;
  number: string;
  type: string;
  sqm: number;
  millesimi: number;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

export default function PropertyDetailPage({ params }: Props): ReactElement {
  const { id } = use(params);
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [studio, setStudio] = useState<StudioInfo | null>(null);
  const [myUnit, setMyUnit] = useState<UnitData | null>(null);
  const [recentNotifications, setRecentNotifications] = useState<NotificationResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [b, u, notifs] = await Promise.all([
        api<BuildingData>(`/buildings/${id}`),
        api<PaginatedResponse<UnitData>>(`/units?buildingId=${id}&limit=1`),
        api<PaginatedResponse<NotificationResponseDto>>('/notifications?limit=4'),
      ]);
      setBuilding(b);
      setMyUnit(u.data[0] ?? null);
      setRecentNotifications(notifs.data);
      void api<StudioInfo>('/studio')
        .then(setStudio)
        .catch(() => {});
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

  if (!building) {
    return (
      <div className="space-y-8">
        <PageHeader title="Immobile non trovato" />
        <p className="text-lg text-muted-foreground">L&apos;immobile richiesto non esiste.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={building.name}
        description={building.address}
        breadcrumbs={[{ label: 'Immobili', href: '/connect/immobili' }, { label: building.name }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BuildingInfoCard
          address={building.address}
          floors={building.floors}
          unitsCount={building.unitsCount}
          iban={building.iban ?? undefined}
        />
        {studio && <AdminCard name={studio.name} phone={studio.phone} email={studio.email} />}
      </div>

      {myUnit && (
        <UnitCard
          floor={myUnit.floor}
          number={myUnit.number}
          type={myUnit.type}
          sqm={myUnit.sqm}
          millesimi={myUnit.millesimi}
        />
      )}

      <NotificationsCard notifications={recentNotifications} />
    </div>
  );
}
