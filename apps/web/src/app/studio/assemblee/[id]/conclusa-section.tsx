'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { CalendarDays, Users, Building2, FileText, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { QuorumMeter } from '@/components/shared/quorum-meter';
import { AttachmentsPicker } from '@/components/assemblies/attachments-picker';
import { EmailDeliveriesTable } from '@/components/assemblies/email-deliveries-table';
import type {
  AssemblyResponseDto,
  ResolutionResponseDto,
  ParticipantResponseDto,
} from '@civicozero/shared/dto/assemblies';

type Assembly = AssemblyResponseDto;
type Resolution = ResolutionResponseDto;
type Participant = ParticipantResponseDto;

function fmtDateLong(d: string, time?: string, endTime?: string): string {
  const date = new Date(d).toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  if (!time) {
    return date;
  }
  return `${date} - ${endTime ? `${time} - ${endTime}` : time}`;
}

function InfoPair({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}): ReactElement {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground font-medium">{label}</p>
        <p className="text-sm break-words">{value}</p>
      </div>
    </div>
  );
}

export function ConclusaSection({ assembly }: { assembly: Assembly }): ReactElement {
  const parts = assembly.participants ?? [];
  const presentCount = parts.filter((p) => p.present).length;
  const nameByCondominoId = new Map(parts.map((p) => [p.condominoId, p.condominoName]));
  const presidentName = assembly.presidentId ? nameByCondominoId.get(assembly.presidentId) : undefined;
  const secretaryName = assembly.secretaryId ? nameByCondominoId.get(assembly.secretaryId) : undefined;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Riepilogo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoPair icon={Building2} label="Immobile" value={assembly.buildingName} />
              <InfoPair
                icon={CalendarDays}
                label="Data"
                value={fmtDateLong(assembly.date, assembly.time, assembly.endTime)}
              />
              <InfoPair icon={Users} label="Presenti" value={`${String(presentCount)} / ${String(parts.length)}`} />
              {presidentName && <InfoPair icon={Users} label="Presidente" value={presidentName} />}
              {secretaryName && <InfoPair icon={Users} label="Segretario" value={secretaryName} />}
            </div>
          </CardContent>
        </Card>
        <QuorumMeter
          current={assembly.presentMillesimi}
          required={assembly.quorumRequired}
          total={assembly.totalMillesimi}
          label="Quorum finale"
        />
      </div>
      <AgendaDiscussionCard items={assembly.agendaItems ?? []} />
      <ResolutionsCard resolutions={assembly.resolutions ?? []} />
      <ParticipantsCard participants={parts} />
      <AttachmentsPicker assemblyId={assembly.id} buildingId={assembly.buildingId} defaultKind="post" />
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground py-2">
          Mostra dettaglio comunicazioni inviate
        </summary>
        <div className="mt-2">
          <EmailDeliveriesTable assemblyId={assembly.id} />
        </div>
      </details>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <Link href={`/studio/assemblee/${assembly.id}/verbale`} className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <FileText className="h-4 w-4 mr-2" />
            Genera Verbale
          </Button>
        </Link>
        <Link href={`/studio/assemblee/${assembly.id}/convocazione`} className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            <Download className="h-4 w-4 mr-2" />
            Convocazione
          </Button>
        </Link>
      </div>
    </div>
  );
}

function AgendaDiscussionCard({ items }: { items: Assembly['agendaItems'] }): ReactElement | null {
  const withContent = (items ?? []).filter((i) => i.description || i.discussion);
  if (withContent.length === 0) {
    return null;
  }
  const sorted = [...(items ?? [])].sort((a, b) => a.order - b.order);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ordine del Giorno e Discussione</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {sorted.map((item, i) => (
          <div key={item.id} className="pb-3 border-b last:border-0">
            <p className="text-sm font-medium break-words">
              {i + 1}. {item.title}
            </p>
            {item.description && <p className="text-xs text-muted-foreground break-words mt-0.5">{item.description}</p>}
            {item.discussion && <p className="text-sm break-words mt-1 whitespace-pre-wrap">{item.discussion}</p>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ResolutionsCard({ resolutions }: { resolutions: Resolution[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delibere</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {resolutions.map((res) => (
            <div key={res.id} className="p-4 bg-muted/50 rounded-xl">
              <ResolutionBadge approved={res.approved} />
              <p className="text-sm font-medium break-words mt-2">{res.title}</p>
              <p className="text-xs text-muted-foreground mt-1">
                A favore: {res.votesFor} - Contrari: {res.votesAgainst}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ResolutionBadge({ approved }: { approved: boolean }): ReactElement {
  const cls = approved ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200';
  return (
    <Badge className={cls} variant="outline">
      {approved ? 'Approvata' : 'Respinta'}
    </Badge>
  );
}

function buildParticipantColumns(): DataListColumn<Participant>[] {
  return [
    { header: 'Nome', cell: (p) => p.condominoName },
    { header: 'Millesimi', cell: (p) => <span className="font-mono">{p.millesimi}</span> },
    { header: 'Presenza', cell: (p) => <PresenceBadge present={p.present} /> },
    {
      header: 'Delega',
      cell: (p) =>
        p.delegation ? (
          <span className="text-sm text-muted-foreground">Delega a {p.delegationName ?? p.delegation}</span>
        ) : (
          '-'
        ),
    },
  ];
}

function ParticipantMobileCard({ p }: { p: Participant }): ReactElement {
  return (
    <div className="space-y-1">
      <PresenceBadge present={p.present} />
      <p className="text-sm font-medium break-words">{p.condominoName}</p>
      <p className="text-xs text-muted-foreground font-mono">{p.millesimi} mill.</p>
      {p.delegation && (
        <p className="text-xs text-muted-foreground break-words">Delega a {p.delegationName ?? p.delegation}</p>
      )}
    </div>
  );
}

function ParticipantsCard({ participants }: { participants: Participant[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Partecipanti</CardTitle>
      </CardHeader>
      <CardContent>
        <DataList
          data={participants}
          columns={buildParticipantColumns()}
          renderMobile={(p) => <ParticipantMobileCard p={p} />}
          rowKey={(p) => p.condominoId}
        />
      </CardContent>
    </Card>
  );
}

function PresenceBadge({ present }: { present: boolean }): ReactElement {
  if (present) {
    return (
      <Badge className="bg-emerald-50 text-emerald-700" variant="outline">
        Presente
      </Badge>
    );
  }
  return <Badge variant="outline">Assente</Badge>;
}
