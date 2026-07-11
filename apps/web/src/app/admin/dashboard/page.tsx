'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  Euro,
  CreditCard,
  Activity,
  Settings,
  Brain,
  ListTodo,
  Receipt,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/stat-card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';

import type { AdminDashboardDto, AdminActivityLogDto } from '@civicozero/shared/dto/admin';

const typeColors: Record<string, string> = {
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  error: 'bg-red-50 text-red-700 border-red-200',
};

const quickLinks = [
  { label: 'Amministratori', icon: Users, to: '/admin/amministratori' },
  { label: 'Piani', icon: CreditCard, to: '/admin/piani' },
  { label: 'Sistema', icon: Settings, to: '/admin/sistema' },
  { label: 'AI Settings', icon: Brain, to: '/admin/ai-settings' },
  { label: 'Code', icon: ListTodo, to: '/admin/code' },
  { label: 'Abbonamenti', icon: Receipt, to: '/admin/abbonamenti' },
];

function fmtTimestamp(ts: string): string {
  return new Date(ts).toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const activityColumns: DataListColumn<AdminActivityLogDto>[] = [
  { header: 'Data', cell: (e) => <span className="text-muted-foreground">{fmtTimestamp(e.timestamp)}</span> },
  { header: 'Azione', cell: (e) => <span className="font-medium">{e.action}</span> },
  { header: 'Attore', cell: (e) => e.actor },
  { header: 'Destinazione', cell: (e) => e.target },
  {
    header: 'Tipo',
    cell: (e) => (
      <Badge variant="outline" className={cn(typeColors[e.type])}>
        {e.type}
      </Badge>
    ),
  },
];

function renderActivityMobile(entry: AdminActivityLogDto): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm">{entry.action}</p>
        <Badge variant="outline" className={cn('text-[10px]', typeColors[entry.type])}>
          {entry.type}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">{fmtTimestamp(entry.timestamp)}</p>
      <p className="text-xs mt-2">
        <span className="text-muted-foreground">Attore: </span>
        {entry.actor}
      </p>
      <p className="text-xs">
        <span className="text-muted-foreground">Destinazione: </span>
        {entry.target}
      </p>
    </>
  );
}

function ActivityLogCard({ entries }: { entries: AdminActivityLogDto[] }): ReactElement {
  return (
    <Card className="lg:col-span-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Log Attività
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Nessuna attività registrata</p>
        ) : (
          <DataList data={entries} columns={activityColumns} rowKey={(e) => e.id} renderMobile={renderActivityMobile} />
        )}
      </CardContent>
    </Card>
  );
}

function QuickLinksCard(): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Link Rapidi</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3">
          {quickLinks.map((link) => (
            <Link key={link.label} href={link.to}>
              <Button variant="outline" className="w-full justify-start gap-2 text-sm h-auto py-3">
                <link.icon className="h-4 w-4 flex-shrink-0 text-primary" />
                <span className="truncate">{link.label}</span>
              </Button>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage(): ReactElement {
  const [stats, setStats] = useState<AdminDashboardDto | null>(null);
  const [activity, setActivity] = useState<AdminActivityLogDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [data, log] = await Promise.all([
        api<AdminDashboardDto>('/admin/dashboard'),
        api<AdminActivityLogDto[]>('/admin/activity-log?limit=20'),
      ]);
      setStats(data);
      setActivity(log);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const revenueFormatted = ((stats?.revenue ?? 0) / 100).toLocaleString('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Building2} label="Studi Totali" value={stats?.totalStudios ?? 0} />
        <StatCard icon={Users} label="Utenti Totali" value={stats?.totalUsers ?? 0} />
        <StatCard icon={Euro} label="Ricavi Mensili" value={revenueFormatted} />
        <StatCard icon={CreditCard} label="Abbonamenti Attivi" value={stats?.activeSubscriptions ?? 0} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <ActivityLogCard entries={activity} />
        <QuickLinksCard />
      </div>
    </div>
  );
}
