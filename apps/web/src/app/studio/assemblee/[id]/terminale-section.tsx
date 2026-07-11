'use client';

import { type ReactElement } from 'react';
import { Ban, UserX, CalendarDays, MapPin, Building2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface TerminaleAssembly {
  status: string;
  date: string;
  time?: string;
  endTime?: string;
  location: string;
  buildingName: string;
}

function formatDateTime(date: string, time?: string, endTime?: string): string {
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

function InfoRow({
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

export function TerminaleSection({ assembly }: { assembly: TerminaleAssembly }): ReactElement {
  const deserta = assembly.status === 'deserta';
  const Icon = deserta ? UserX : Ban;
  const tone = deserta ? 'text-amber-600' : 'text-red-600';
  const title = deserta ? 'Assemblea andata deserta' : 'Assemblea annullata';
  const message = deserta
    ? "Il quorum non è stato raggiunto, quindi l'assemblea è andata deserta. Valuta una nuova convocazione."
    : 'Questa assemblea è stata annullata. I partecipanti già convocati sono stati notificati.';

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center gap-3 pb-6 border-b">
          <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-muted ${tone}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground max-w-md">{message}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
          <InfoRow
            icon={CalendarDays}
            label="Data"
            value={formatDateTime(assembly.date, assembly.time, assembly.endTime)}
          />
          <InfoRow icon={MapPin} label="Luogo" value={assembly.location} />
          <InfoRow icon={Building2} label="Immobile" value={assembly.buildingName} />
        </div>
      </CardContent>
    </Card>
  );
}
