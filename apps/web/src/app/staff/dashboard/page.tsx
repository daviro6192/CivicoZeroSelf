'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MessageSquare, Wrench, ChevronRight, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';
import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

function RecentTickets({ items }: { items: TicketResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle>Ticket Recenti</CardTitle>
          <Link
            href="/staff/ticket"
            className="text-sm text-primary-400 hover:text-primary-500 font-medium flex items-center gap-1"
          >
            Vedi tutti <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.map((ticket) => (
            <div key={ticket.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gray-50">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{ticket.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {ticket.buildingName} &middot; {ticket.condominoName}
                </p>
              </div>
              <StatusBadge status={ticket.status} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentMaintenance({ items }: { items: MaintenanceResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle>Manutenzioni Recenti</CardTitle>
          <Link
            href="/staff/manutenzioni"
            className="text-sm text-primary-400 hover:text-primary-500 font-medium flex items-center gap-1"
          >
            Vedi tutte <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gray-50">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{m.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {m.buildingName} &middot; {m.supplierName ?? 'Non assegnato'}
                </p>
              </div>
              <StatusBadge status={m.status} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function QuickActions(): ReactElement {
  return (
    <div className="flex items-center gap-4">
      <Link href="/staff/ticket">
        <Button>
          <MessageSquare className="h-4 w-4 mr-2" />
          Gestisci Ticket
        </Button>
      </Link>
      <Link href="/staff/manutenzioni">
        <Button variant="outline">
          <Wrench className="h-4 w-4 mr-2" />
          Gestisci Manutenzioni
        </Button>
      </Link>
    </div>
  );
}

export default function StaffDashboardPage(): ReactElement {
  const [tickets, setTickets] = useState<TicketResponseDto[]>([]);
  const [maintenances, setMaintenances] = useState<MaintenanceResponseDto[]>([]);

  const load = useCallback(async () => {
    try {
      const [t, m] = await Promise.all([
        api<PaginatedResponse<TicketResponseDto>>('/tickets?limit=100'),
        api<PaginatedResponse<MaintenanceResponseDto>>('/maintenances?limit=100'),
      ]);
      setTickets(t.data);
      setMaintenances(m.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openTickets = tickets.filter((t) => t.status === 'aperto' || t.status === 'in_lavorazione');
  const resolvedTickets = tickets.filter((t) => t.status === 'risolto');
  const activeMaint = maintenances.filter((m) => m.status === 'in_corso' || m.status === 'programmata');
  const completedMaint = maintenances.filter((m) => m.status === 'completato');

  const recentTickets = [...tickets]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);
  const recentMaint = [...maintenances]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" description="Panoramica operativa dello staff" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={MessageSquare} label="Ticket Aperti" value={openTickets.length} />
        <StatCard icon={CheckCircle} label="Ticket Risolti" value={resolvedTickets.length} />
        <StatCard icon={Wrench} label="Manutenzioni Attive" value={activeMaint.length} />
        <StatCard icon={AlertTriangle} label="Manutenzioni Completate" value={completedMaint.length} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentTickets items={recentTickets} />
        <RecentMaintenance items={recentMaint} />
      </div>
      <QuickActions />
    </div>
  );
}
