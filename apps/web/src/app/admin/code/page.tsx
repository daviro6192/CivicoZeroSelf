'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { Mail, Brain, ListTodo, CheckCircle2, XCircle, Clock, AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/stat-card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';

import type { AiQueueJobDto, AiQueueStatsDto } from '@civicozero/shared/dto/admin';
import type { EmailJobResponseDto, EmailQueueStatsDto } from '@civicozero/shared/dto/studio';

interface QueueStats {
  inQueue: number;
  processing: number;
  completed: number;
  failed: number;
  deadLetter: number;
}

interface QueueJob {
  id: string;
  name: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'sent';
  createdAt: string;
  duration?: string;
}

const statusConfig: Record<string, { color: string; label: string }> = {
  queued: { color: 'bg-muted text-muted-foreground', label: 'In Coda' },
  processing: { color: 'bg-blue-50 text-blue-700 border-blue-200', label: 'In Elaborazione' },
  completed: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Completato' },
  sent: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Inviato' },
  failed: { color: 'bg-red-50 text-red-700 border-red-200', label: 'Fallito' },
};

function formatMs(ms?: number): string | undefined {
  if (ms === undefined) {
    return undefined;
  }
  if (ms < 1000) {
    return `${String(ms)}ms`;
  }
  return `${(ms / 1000).toFixed(1)}s`;
}

function mapEmailJob(j: EmailJobResponseDto): QueueJob {
  return {
    id: j.id,
    name: `${j.templateSlug} → ${j.recipientEmail}`,
    status: j.status as QueueJob['status'],
    createdAt: j.createdAt,
    duration: j.sentAt ? formatMs(new Date(j.sentAt).getTime() - new Date(j.createdAt).getTime()) : undefined,
  };
}

function mapAiJob(j: AiQueueJobDto): QueueJob {
  return {
    id: j.id,
    name: j.operationType,
    status: (j.status === 'pending' ? 'queued' : j.status) as QueueJob['status'],
    createdAt: j.createdAt,
    duration: formatMs(j.durationMs),
  };
}

function emailToStats(s: EmailQueueStatsDto): QueueStats {
  return { inQueue: s.queued, processing: s.processing, completed: s.sent, failed: s.failed, deadLetter: s.dead };
}

function aiToStats(s: AiQueueStatsDto): QueueStats {
  return { inQueue: s.queued, processing: s.processing, completed: s.completed, failed: s.failed, deadLetter: s.dead };
}

interface QueueSectionProps {
  title: string;
  icon: typeof Mail;
  stats: QueueStats;
  jobs: QueueJob[];
}

function QueueStatsRow({ stats }: { stats: QueueStats }): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <StatCard icon={Inbox} label="In Coda" value={stats.inQueue} />
      <StatCard icon={Clock} label="In Elaborazione" value={stats.processing} />
      <StatCard icon={CheckCircle2} label="Completati" value={stats.completed} />
      <StatCard icon={XCircle} label="Falliti" value={stats.failed} />
      <StatCard icon={AlertTriangle} label="Dead Letter" value={stats.deadLetter} />
    </div>
  );
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function JobStatusPill({ status }: { status: string }): ReactElement {
  return (
    <Badge variant="outline" className={cn(statusConfig[status]?.color)}>
      {statusConfig[status]?.label ?? status}
    </Badge>
  );
}

const QUEUE_COLUMNS: DataListColumn<QueueJob>[] = [
  { header: 'Job', cell: (j) => <span className="font-medium truncate">{j.name}</span> },
  { header: 'Stato', cell: (j) => <JobStatusPill status={j.status} /> },
  { header: 'Creato', cell: (j) => <span className="text-muted-foreground">{fmtTime(j.createdAt)}</span> },
  { header: 'Durata', cell: (j) => <span className="text-muted-foreground">{j.duration ?? '-'}</span> },
];

function renderJobMobile(j: QueueJob): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0 truncate">{j.name}</p>
        <JobStatusPill status={j.status} />
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span>{fmtTime(j.createdAt)}</span>
        {j.duration && <span>&middot; {j.duration}</span>}
      </div>
    </>
  );
}

function QueueJobsTable({ jobs }: { jobs: QueueJob[] }): ReactElement {
  return <DataList data={jobs} columns={QUEUE_COLUMNS} rowKey={(j) => j.id} renderMobile={renderJobMobile} />;
}

function QueueSection({ title, icon: Icon, stats, jobs }: QueueSectionProps): ReactElement {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary" />
        {title}
      </h3>
      <QueueStatsRow stats={stats} />
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Job Recenti</CardTitle>
        </CardHeader>
        <CardContent>
          <QueueJobsTable jobs={jobs} />
        </CardContent>
      </Card>
    </div>
  );
}

const EMPTY_STATS: QueueStats = { inQueue: 0, processing: 0, completed: 0, failed: 0, deadLetter: 0 };

export default function CodePage(): ReactElement {
  const [emailStats, setEmailStats] = useState(EMPTY_STATS);
  const [aiStats, setAiStats] = useState(EMPTY_STATS);
  const [emailJobs, setEmailJobs] = useState<QueueJob[]>([]);
  const [aiJobs, setAiJobs] = useState<QueueJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const [es, as_, ej, aj] = await Promise.all([
          api<EmailQueueStatsDto>('/admin/email-queue'),
          api<AiQueueStatsDto>('/admin/ai-queue'),
          api<EmailJobResponseDto[]>('/admin/email-queue/jobs'),
          api<AiQueueJobDto[]>('/admin/ai-queue/jobs'),
        ]);
        setEmailStats(emailToStats(es));
        setAiStats(aiToStats(as_));
        setEmailJobs(ej.map(mapEmailJob));
        setAiJobs(aj.map(mapAiJob));
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <ListTodo className="h-5 w-5 text-primary" />
        Dashboard Code
      </h2>
      <QueueSection title="Coda Email" icon={Mail} stats={emailStats} jobs={emailJobs} />
      <QueueSection title="Coda AI" icon={Brain} stats={aiStats} jobs={aiJobs} />
    </div>
  );
}
