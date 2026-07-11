import { type ReactElement, useState, useEffect } from 'react';
import { CalendarDays, Clock, MapPin, CheckCircle2, XCircle, Users, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

interface Participant {
  id: string;
  condominoId: string;
  condominoName: string;
  millesimi: number;
  present: boolean;
}

interface Resolution {
  id: string;
  title: string;
  approved: boolean;
  votesFor: number;
  votesAgainst: number;
}

interface Assembly {
  date: string;
  firstCall?: string;
  secondCall?: string;
  location?: string;
  type: string;
  status: string;
  presentMillesimi?: number;
  totalMillesimi?: number;
  quorumReached?: boolean;
  participants?: Participant[];
  resolutions?: Resolution[];
}

const typeLabel: Record<string, string> = { ordinaria: 'Ordinaria', straordinaria: 'Straordinaria' };

export function AssemblyInfoCard({ assembly }: { assembly: Assembly }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Informazioni</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 text-sm">
          <CalendarDays className="h-5 w-5 text-primary shrink-0" />
          {new Date(assembly.date).toLocaleDateString('it-IT', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </div>
        {assembly.firstCall && (
          <div className="flex items-center gap-3 text-sm">
            <Clock className="h-5 w-5 text-primary shrink-0" />I conv. {assembly.firstCall} &mdash; II conv.{' '}
            {assembly.secondCall}
          </div>
        )}
        {assembly.location && (
          <div className="flex items-center gap-3 text-sm">
            <MapPin className="h-5 w-5 text-primary shrink-0" />
            {assembly.location}
          </div>
        )}
        <Badge variant={assembly.type === 'straordinaria' ? 'destructive' : 'default'}>
          {typeLabel[assembly.type]}
        </Badge>
        {assembly.status === 'conclusa' && (
          <div className="flex items-center gap-3 text-sm">
            <Users className="h-5 w-5 text-primary shrink-0" />
            Millesimi presenti: {assembly.presentMillesimi}/{assembly.totalMillesimi}
            {assembly.quorumReached ? ' (Quorum raggiunto)' : ' (Quorum non raggiunto)'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ParticipantsCard({ participants }: { participants: Participant[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Partecipanti
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {participants.map((p) => (
          <div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0">
            <span className="text-sm font-medium">{p.condominoName}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{p.millesimi} mill.</span>
              <Badge variant={p.present ? 'default' : 'secondary'}>{p.present ? 'Presente' : 'Assente'}</Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

const RSVP_OPTIONS = [
  { value: 'confirmed', label: 'Confermo' },
  { value: 'declined', label: 'Non partecipo' },
  { value: 'delega', label: 'Delego' },
];

export function RsvpCard({
  assemblyId,
  status,
  participants,
  onSubmitted,
}: {
  assemblyId: string;
  status: string;
  participants: Participant[];
  onSubmitted: () => void;
}): ReactElement | null {
  const [rsvp, setRsvp] = useState('');
  const [delegateTo, setDelegateTo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // the "Delego" button in the convocation email lands here with ?azione=delega
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('azione') === 'delega') {
      setRsvp('delega');
    }
  }, []);

  if (status !== 'convocata') {
    return null;
  }

  const isDelega = rsvp === 'delega';
  const canSubmit = Boolean(rsvp) && (!isDelega || Boolean(delegateTo));
  const delegateOptions = participants.map((p) => ({ value: p.condominoId, label: p.condominoName }));

  const handleSubmit = async (): Promise<void> => {
    if (!canSubmit) {
      return;
    }
    setSubmitting(true);
    try {
      // a delega means the condomino is represented, not personally present: declined + delegateTo
      const body = isDelega ? { status: 'declined', delegateTo } : { status: rsvp };
      await api(`/assemblies/${assemblyId}/rsvp`, { method: 'POST', body: JSON.stringify(body) });
      toast.success(isDelega ? 'Delega registrata' : 'Risposta registrata');
      onSubmitted();
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Send className="h-5 w-5 text-primary" />
          Conferma Presenza
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ComboSelect value={rsvp} onChange={setRsvp} options={RSVP_OPTIONS} placeholder="Seleziona la tua risposta" />
        {isDelega && (
          <ComboSelect
            value={delegateTo}
            onChange={setDelegateTo}
            options={delegateOptions}
            searchable
            placeholder="A chi deleghi?"
          />
        )}
        <Button
          onClick={() => {
            void handleSubmit();
          }}
          disabled={submitting || !canSubmit}
        >
          Invia risposta
        </Button>
      </CardContent>
    </Card>
  );
}

export function ResolutionsCard({ resolutions }: { resolutions: Resolution[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Delibere</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {resolutions.map((res) => (
          <div key={res.id} className="flex items-start gap-4 py-4 border-b last:border-0">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${res.approved ? 'bg-emerald-50' : 'bg-red-50'}`}
            >
              {res.approved ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium">{res.title}</p>
              <div className="flex items-center gap-4 mt-2">
                <Badge variant={res.approved ? 'default' : 'destructive'}>
                  {res.approved ? 'Approvata' : 'Respinta'}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  Favorevoli: {res.votesFor} &mdash; Contrari: {res.votesAgainst}
                </span>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
