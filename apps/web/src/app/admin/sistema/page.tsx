'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { Cpu, HardDrive, MemoryStick, Clock, Server, Database, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { StatCard } from '@/components/shared/stat-card';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';

import type { SystemMetricsResponseDto } from '@civicozero/shared/dto/admin';

const statusColors: Record<string, string> = {
  connected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  degraded: 'bg-amber-50 text-amber-700 border-amber-200',
  disconnected: 'bg-red-50 text-red-700 border-red-200',
  unknown: 'bg-muted text-muted-foreground',
};

const statusLabels: Record<string, string> = {
  connected: 'Connesso',
  degraded: 'Degradato',
  disconnected: 'Disconnesso',
  unknown: 'Sconosciuto',
};

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${String(days)}g ${String(hours)}h`;
}

interface ServiceItem {
  name: string;
  status: string;
  icon: typeof Database;
}

function buildServices(m: SystemMetricsResponseDto): ServiceItem[] {
  return [
    { name: 'PostgreSQL', status: m.dbStatus, icon: Database },
    { name: 'Redis', status: m.redisStatus, icon: Server },
    { name: 'Garage (S3)', status: m.garageStatus, icon: HardDrive },
  ];
}

function MetricsBlock({ metrics }: { metrics: SystemMetricsResponseDto }): ReactElement {
  const items = [
    { label: 'CPU', percent: Math.round(metrics.cpuUsage), value: `${metrics.cpuUsage.toFixed(1)}%` },
    { label: 'RAM', percent: Math.round(metrics.ramUsage), value: `${metrics.ramUsage.toFixed(1)}%` },
    { label: 'Disco', percent: Math.round(metrics.diskUsage), value: `${metrics.diskUsage.toFixed(1)}%` },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-primary" />
          Metriche di Sistema
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {items.map((m) => (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{m.label}</span>
                <span className="text-muted-foreground">{m.value}</span>
              </div>
              <Progress value={m.percent} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ServicesBlock({ services }: { services: ServiceItem[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Server className="h-5 w-5 text-primary" />
          Stato Servizi
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {services.map((service) => (
            <div key={service.name} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/50">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
                  <service.icon className="h-5 w-5 text-primary" />
                </div>
                <p className="text-sm font-medium break-words">{service.name}</p>
              </div>
              <Badge variant="outline" className={cn('shrink-0', statusColors[service.status] ?? statusColors.unknown)}>
                {statusLabels[service.status] ?? service.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SistemaPage(): ReactElement {
  const [metrics, setMetrics] = useState<SystemMetricsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const m = await api<SystemMetricsResponseDto>('/admin/system-metrics');
        setMetrics(m);
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !metrics) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Clock} label="Uptime" value={formatUptime(metrics.uptime)} />
        <StatCard icon={Cpu} label="CPU" value={`${metrics.cpuUsage.toFixed(1)}%`} />
        <StatCard icon={MemoryStick} label="RAM" value={`${metrics.ramUsage.toFixed(1)}%`} />
        <StatCard icon={HardDrive} label="Versione" value={metrics.appVersion} />
      </div>
      <MetricsBlock metrics={metrics} />
      <ServicesBlock services={buildServices(metrics)} />
    </div>
  );
}
