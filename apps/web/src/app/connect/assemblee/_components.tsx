import { type ReactElement } from 'react';
import Link from 'next/link';
import { CalendarDays, MapPin, Clock, ChevronRight, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/status-badge';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';

const typeLabel: Record<string, string> = { ordinaria: 'Ordinaria', straordinaria: 'Straordinaria' };

function formatCall(iso: string | undefined): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  const date = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  return `${date} ${time}`;
}

type Assembly = AssemblyResponseDto;

interface AssemblyCardProps {
  assembly: Assembly;
}

export function AssemblyCard({ assembly }: AssemblyCardProps): ReactElement {
  return (
    <Link href={`/connect/assemblee/${assembly.id}`}>
      <Card className="hover:shadow-md transition-shadow h-full">
        <CardHeader>
          <div className="flex items-start justify-between">
            <CardTitle className="text-xl">{assembly.title}</CardTitle>
            <StatusBadge status={assembly.status} />
          </div>
          <CardDescription>{assembly.buildingName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <CalendarDays className="h-5 w-5 text-primary" />
            {new Date(assembly.date).toLocaleDateString('it-IT', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Clock className="h-5 w-5 text-primary" />I conv. {formatCall(assembly.firstCall)} &mdash; II conv.{' '}
            {formatCall(assembly.secondCall)}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <MapPin className="h-5 w-5 text-primary" />
            {assembly.location}
          </div>
          <Badge variant={assembly.type === 'straordinaria' ? 'destructive' : 'default'}>
            {typeLabel[assembly.type]}
          </Badge>
        </CardContent>
        <CardFooter>
          <span className="text-sm text-primary flex items-center gap-1">
            Dettagli <ChevronRight className="h-4 w-4" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}

export function PastAssemblyCard({ assembly }: AssemblyCardProps): ReactElement {
  return (
    <Link href={`/connect/assemblee/${assembly.id}`}>
      <Card className="hover:shadow-md transition-shadow h-full">
        <CardHeader>
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{assembly.title}</CardTitle>
            <StatusBadge status={assembly.status} />
          </div>
          <CardDescription>{assembly.buildingName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <CalendarDays className="h-5 w-5" />
            {new Date(assembly.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Users className="h-5 w-5" />
            {(assembly.participants ?? []).filter((p) => p.present).length} /{' '}
            {assembly.participantsCount ?? assembly.participants?.length ?? 0} presenti
          </div>
          <Badge variant="secondary">{typeLabel[assembly.type]}</Badge>
        </CardContent>
        <CardFooter>
          <span className="text-sm text-primary flex items-center gap-1">
            Vedi verbale <ChevronRight className="h-4 w-4" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
