'use client';

import { type ReactElement, useState } from 'react';
import { CalendarDays, MapPin, Clock, Building2, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { AttachmentsPicker } from '@/components/assemblies/attachments-picker';
import { OpenAssemblyModal } from '@/components/assemblies/open-assembly-modal';

function InfoPair({
  icon: Icon,
  label,
  value,
  bold,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  bold?: boolean;
}): ReactElement {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground font-medium">{label}</p>
        <p className={bold ? 'text-sm break-words font-bold' : 'text-sm break-words'}>{value}</p>
      </div>
    </div>
  );
}

interface Participant {
  id: string;
  condominoId: string;
  condominoName: string;
  millesimi: number;
  present: boolean;
  delegation?: string;
  rsvpStatus: string;
}

interface Resolution {
  id: string;
  title: string;
  votesFor: number;
  votesAgainst: number;
  approved: boolean;
}

function formatAssemblyDateTime(date: string, time?: string, endTime?: string): string {
  const day = new Date(date).toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const start = time ? ` - ${time}` : '';
  const end = endTime ? ` - ${endTime}` : '';
  return `${day}${start}${end}`;
}

function formatCallDateTime(iso?: string): string {
  if (!iso) {
    return '-';
  }
  return new Date(iso).toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface AssemblyData {
  id: string;
  title: string;
  buildingId: string;
  buildingName: string;
  date: string;
  time: string;
  endTime?: string;
  type: string;
  status: string;
  firstCall?: string;
  secondCall?: string;
  presidentId?: string;
  secretaryId?: string;
  location: string;
  presentMillesimi: number;
  quorumRequired: number;
  totalMillesimi: number;
  estimatedPresentMillesimi?: number;
  estimatedPresentHeads?: number;
  participants?: Participant[];
  resolutions?: Resolution[];
  agendaItems?: { id: string; title: string; description?: string; order: number }[];
}

interface Condomino {
  id: string;
  firstName: string;
  lastName: string;
  millesimi: number;
}

function AgendaList({ items }: { items: AssemblyData['agendaItems'] }): ReactElement {
  const sorted = [...(items ?? [])].sort((a, b) => a.order - b.order);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Ordine del Giorno
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessun punto in agenda</p>
        ) : (
          <div className="space-y-2">
            {sorted.map((item) => (
              <div key={item.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                <span className="text-xs font-mono text-muted-foreground w-6 shrink-0 mt-0.5">{item.order}.</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm break-words">{item.title}</p>
                  {item.description && (
                    <p className="text-xs text-muted-foreground break-words mt-0.5">{item.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const CONDOMINI_COLUMNS: DataListColumn<Condomino>[] = [
  { header: 'Nome', cell: (c) => `${c.firstName} ${c.lastName}` },
  { header: 'Millesimi', cell: (c) => <span className="font-mono">{c.millesimi}</span> },
  { header: 'Presenza', cell: () => <span className="text-muted-foreground text-sm">Da confermare</span> },
];

export function ConvocataSection({
  assembly,
  condomini,
  onAction,
  onReload,
}: {
  assembly: AssemblyData;
  condomini: Condomino[];
  onAction?: (action: string) => void;
  onReload?: () => void;
}): ReactElement {
  const [openModal, setOpenModal] = useState(false);
  const modalParticipants = (assembly.participants ?? []).map((p) => ({
    id: p.id,
    condominoId: p.condominoId,
    condominoName: p.condominoName,
    millesimi: p.millesimi,
    present: p.present,
    delegation: p.delegation,
    rsvpStatus: p.rsvpStatus,
  }));
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Informazioni</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <InfoPair icon={Building2} label="Immobile" value={assembly.buildingName} />
            <InfoPair
              icon={CalendarDays}
              label="Data"
              value={formatAssemblyDateTime(assembly.date, assembly.time, assembly.endTime)}
            />
            <InfoPair icon={Clock} label="Prima convocazione" value={formatCallDateTime(assembly.firstCall)} />
            <InfoPair icon={Clock} label="Seconda convocazione" value={formatCallDateTime(assembly.secondCall)} bold />
            <InfoPair icon={MapPin} label="Luogo" value={assembly.location} />
          </div>
          <div className="mt-6">
            <Badge variant={assembly.type === 'straordinaria' ? 'outline' : 'secondary'}>
              {assembly.type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria'}
            </Badge>
          </div>
        </CardContent>
      </Card>
      <AgendaList items={assembly.agendaItems} />
      <AttachmentsPicker assemblyId={assembly.id} buildingId={assembly.buildingId} defaultKind="pre" canEdit={false} />
      <Card>
        <CardHeader>
          <CardTitle>Partecipanti convocati</CardTitle>
        </CardHeader>
        <CardContent>
          <DataList
            data={condomini}
            columns={CONDOMINI_COLUMNS}
            renderMobile={(c) => (
              <div className="space-y-1">
                <p className="text-sm font-medium truncate">
                  {c.firstName} {c.lastName}
                </p>
                <p className="text-xs text-muted-foreground font-mono">{c.millesimi} mill.</p>
                <p className="text-xs text-muted-foreground">Da confermare</p>
              </div>
            )}
            rowKey={(c) => c.id}
          />
        </CardContent>
      </Card>
      <div className="flex flex-col sm:flex-row sm:justify-end gap-2 sm:gap-3">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => {
            onAction?.('cancel');
          }}
        >
          Annulla assemblea
        </Button>
        <Button
          className="w-full sm:w-auto"
          onClick={() => {
            setOpenModal(true);
          }}
        >
          Apri sessione
        </Button>
      </div>
      <OpenAssemblyModal
        open={openModal}
        onOpenChange={setOpenModal}
        assemblyId={assembly.id}
        participants={modalParticipants}
        totalMillesimi={assembly.totalMillesimi}
        presidentId={assembly.presidentId}
        secretaryId={assembly.secretaryId}
        onStarted={() => {
          onReload?.();
        }}
      />
    </div>
  );
}
