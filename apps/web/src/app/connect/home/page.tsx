'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  AlertCircle,
  FileText,
  CalendarDays,
  Bell,
  Truck,
  Wrench,
  UserCircle,
  Plus,
  MessageSquare,
  Mail,
} from 'lucide-react';
import { api } from '@/lib/api-client';
import { useCurrentBuilding } from '@/context/current-building-context';

import type { RateResponseDto } from '@civicozero/shared/dto/finance';
import type { NotificationResponseDto } from '@civicozero/shared/dto/notifications';
import { QuickActions, UnpaidAlert, NextRateCard, AllPaidBanner, RecentActivity, ExtraNavigation } from './_components';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

interface ConnectProperty {
  id: string;
  number: string;
  floor: number;
  building: { id: string; name: string; address: string };
}

const quickActions = [
  { label: 'Segnalazione', icon: Plus, href: '/connect/segnalazioni/nuova', color: 'bg-emerald-500 text-white' },
  { label: 'Documenti', icon: FileText, href: '/connect/documenti', color: 'bg-blue-500 text-white' },
  { label: 'Assemblee', icon: CalendarDays, href: '/connect/assemblee', color: 'bg-amber-500 text-white' },
];

const extraNav = [
  { label: 'Segnalazioni', icon: MessageSquare, href: '/connect/segnalazioni', color: 'bg-accent-50 text-accent-600' },
  { label: 'Comunicazioni', icon: Mail, href: '/connect/comunicazioni', color: 'bg-violet-50 text-violet-600' },
  { label: 'Fornitori', icon: Truck, href: '/connect/fornitori', color: 'bg-amber-50 text-amber-600' },
  { label: 'Interventi', icon: Wrench, href: '/connect/interventi', color: 'bg-blue-50 text-blue-600' },
  { label: 'Profilo', icon: UserCircle, href: '/connect/profilo', color: 'bg-muted text-muted-foreground' },
];

const typeIcons: Record<string, typeof Bell> = {
  ticket: AlertCircle,
  rate: CreditCard,
  assembly: CalendarDays,
  document: FileText,
  communication: Mail,
};

export default function ConnectHomePage(): ReactElement {
  const { buildings, currentId } = useCurrentBuilding();
  const currentBuildingName = buildings.find((b) => b.buildingId === currentId)?.buildingName;
  const [property, setProperty] = useState<ConnectProperty | null>(null);
  const [myRates, setMyRates] = useState<RateResponseDto[]>([]);
  const [recentNotifications, setRecentNotifications] = useState<NotificationResponseDto[]>([]);

  const load = useCallback(async () => {
    try {
      const [props, rates, notifs] = await Promise.all([
        api<ConnectProperty[]>('/auth/me/properties'),
        api<PaginatedResponse<RateResponseDto>>('/rates?limit=100'),
        api<PaginatedResponse<NotificationResponseDto>>('/notifications?limit=4'),
      ]);
      // /auth/me/properties returns units across all buildings; show only the current one.
      setProperty(props.find((p) => p.building.id === currentId) ?? null);
      setMyRates(rates.data);
      setRecentNotifications(notifs.data);
    } catch {}
  }, [currentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const unpaidRates = myRates.filter((r) => r.status !== 'paid');
  const nextRate = unpaidRates.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground">
        <p className="text-sm font-medium opacity-80">{property?.building.name ?? currentBuildingName}</p>
        <h1 className="text-2xl font-bold mt-1">
          {property ? `${property.number}, Piano ${String(property.floor)}` : 'Nessuna unità in questo condominio'}
        </h1>
        {property && <p className="text-sm opacity-70 mt-1">{property.building.address}</p>}
      </div>

      <QuickActions actions={quickActions} />
      <ExtraNavigation items={extraNav} />
      <UnpaidAlert unpaidRates={unpaidRates} />
      {nextRate && <NextRateCard nextRate={nextRate} />}
      {unpaidRates.length === 0 && <AllPaidBanner />}
      <RecentActivity notifications={recentNotifications} typeIcons={typeIcons} />
    </div>
  );
}
