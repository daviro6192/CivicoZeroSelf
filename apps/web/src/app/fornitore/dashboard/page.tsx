'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Wrench, CheckCircle, CreditCard, ChevronRight, Mail } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { StatCard } from '@/components/shared/stat-card';
import { SupplierRatingsCard } from '@/components/shared/supplier-ratings-card';
import { api } from '@/lib/api-client';
import type { SupplierResponseDto } from '@civicozero/shared/dto/suppliers';

import type { MaintenanceResponseDto } from '@civicozero/shared/dto/maintenance';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
}

const TOTAL_UNPAID = 2400.0;

function RecentJobs({ items }: { items: MaintenanceResponseDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle>Lavori Recenti</CardTitle>
          <Link
            href="/fornitore/lavori"
            className="text-sm text-primary-400 hover:text-primary-500 font-medium flex items-center gap-1"
          >
            Vedi tutti <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-6">Nessun lavoro assegnato.</p>
        ) : (
          <div className="space-y-3">
            {items.map((job) => (
              <Link
                key={job.id}
                href={`/fornitore/lavori/${job.id}`}
                className="block p-3 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{job.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {job.buildingName} &middot; {job.category}
                    </p>
                  </div>
                  <span className="text-sm font-mono text-gray-700 shrink-0">
                    {(job.cost ?? 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={job.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LinkRequestsBanner({ pendingCount }: { pendingCount: number }): ReactElement | null {
  if (pendingCount <= 0) {
    return null;
  }
  const label =
    pendingCount === 1
      ? '1 richiesta di collegamento in sospeso'
      : `${String(pendingCount)} richieste di collegamento in sospeso`;
  return (
    <Link
      href="/fornitore/richieste-collegamento"
      className="block rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3 hover:bg-primary-100 transition-colors"
    >
      <div className="flex items-center gap-3">
        <Mail className="h-5 w-5 text-primary-600 shrink-0" />
        <p className="text-sm font-medium text-primary-900 flex-1">{label}</p>
        <ChevronRight className="h-4 w-4 text-primary-600 shrink-0" />
      </div>
    </Link>
  );
}

export default function SupplierDashboardPage(): ReactElement {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [myJobs, setMyJobs] = useState<MaintenanceResponseDto[]>([]);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [pendingLinkRequests, setPendingLinkRequests] = useState(0);

  const load = useCallback(async () => {
    try {
      const [me, jobs, supplier, summary] = await Promise.all([
        api<UserProfile>('/auth/me'),
        api<PaginatedResponse<MaintenanceResponseDto>>('/maintenances?limit=100'),
        api<SupplierResponseDto>('/suppliers/me', { silent: true }).catch(() => null),
        api<{ pendingCount: number }>('/supplier-link-requests/summary', { silent: true }).catch(() => ({
          pendingCount: 0,
        })),
      ]);
      setProfile(me);
      setMyJobs(jobs.data);
      setSupplierId(supplier?.id ?? null);
      setPendingLinkRequests(summary.pendingCount);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeJobs = myJobs.filter(
    (m) => m.status === 'in_corso' || m.status === 'programmata' || m.status === 'in_attesa',
  );
  const completedJobs = myJobs.filter((m) => m.status === 'completato');
  const recentJobs = [...myJobs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">
          Benvenuto, {profile?.firstName} {profile?.lastName}
        </h1>
        <p className="text-base text-gray-500 mt-1">Ecco il riepilogo della tua attività</p>
      </div>
      <LinkRequestsBanner pendingCount={pendingLinkRequests} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard icon={Wrench} label="Lavori Attivi" value={activeJobs.length} />
        <StatCard icon={CheckCircle} label="Lavori Completati" value={completedJobs.length} />
        <StatCard
          icon={CreditCard}
          label="Pagamenti in Attesa"
          value={TOTAL_UNPAID.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
        />
      </div>
      <RecentJobs items={recentJobs} />
      {supplierId && <SupplierRatingsCard supplierId={supplierId} showOwnVote={false} />}
    </div>
  );
}
