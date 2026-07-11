'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { FileText, Send, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api, apiPostDownload } from '@/lib/api-client';
import { MINUTES_TEXT_MAX } from '@/lib/validators';
import { toast } from 'sonner';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';

import { TextareaField } from '@/components/ui/textarea-field';
function ResolutionsList({ resolutions }: { resolutions: AssemblyResponseDto['resolutions'] }): ReactElement {
  const items = resolutions ?? [];
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna delibera registrata.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((res) => (
        <div key={res.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <div>
            <p className="text-sm font-medium">{res.title}</p>
            <p className="text-xs text-muted-foreground">
              A favore: {res.votesFor} - Contrari: {res.votesAgainst}
            </p>
          </div>
          <Badge
            className={
              res.approved
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }
            variant="outline"
          >
            {res.approved ? 'Approvata' : 'Respinta'}
          </Badge>
        </div>
      ))}
    </div>
  );
}

function AgendaNotesList({ agendaItems }: { agendaItems: AssemblyResponseDto['agendaItems'] }): ReactElement {
  const items = [...(agendaItems ?? [])].sort((a, b) => a.order - b.order);
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessun punto all&apos;ordine del giorno.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={it.id} className="text-sm">
          <p className="font-medium break-words">
            {i + 1}. {it.title}
            {it.addedDuringSession && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">(emerso in seduta)</span>
            )}
          </p>
          {it.discussion ? (
            <p className="text-muted-foreground whitespace-pre-wrap mt-0.5">{it.discussion}</p>
          ) : (
            <p className="text-amber-600 text-xs mt-0.5">Nessuna nota inserita per questo punto.</p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function VerbalePage(): ReactElement {
  const params = useParams();
  const assemblyId = params.id as string;
  const [assembly, setAssembly] = useState<AssemblyResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [customText, setCustomText] = useState('');

  const load = useCallback(async () => {
    try {
      setAssembly(await api<AssemblyResponseDto>(`/assemblies/${assemblyId}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [assemblyId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }

  if (!assembly) {
    return <EmptyState icon={FileText} title="Assemblea non trovata" />;
  }

  return (
    <div>
      <PageHeader
        title="Verbale Assemblea"
        breadcrumbs={[
          { label: 'Assemblee', href: '/studio/assemblee' },
          { label: assembly.title, href: `/studio/assemblee/${assemblyId}` },
          { label: 'Verbale' },
        ]}
      />
      <VerbaleBody
        assemblyId={assemblyId}
        assembly={assembly}
        customText={customText}
        onCustomText={setCustomText}
        onSent={() => void load()}
      />
    </div>
  );
}

function SentBanner({ sentAt }: { sentAt: string }): ReactElement {
  const when = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(sentAt));
  return (
    <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
      <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
      <div>
        <p className="text-sm font-semibold">Verbale inviato</p>
        <p className="text-xs">Comunicato ai condòmini il {when}. Da qui decorrono i termini di impugnazione.</p>
      </div>
    </div>
  );
}

function VerbaleBody({
  assemblyId,
  assembly,
  customText,
  onCustomText,
  onSent,
}: {
  assemblyId: string;
  assembly: AssemblyResponseDto;
  customText: string;
  onCustomText: (v: string) => void;
  onSent: () => void;
}): ReactElement {
  const [busy, setBusy] = useState(false);
  const [includeResolutions, setIncludeResolutions] = useState(false);
  const alreadySent = Boolean(assembly.minutesSentAt);
  const handle = (fn: () => Promise<void>): void => {
    setBusy(true);
    void fn()
      .catch(() => {
        // toast specifico gia mostrato da ApiErrorListener tramite resolveErrorMessage
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <div className="max-w-3xl space-y-6">
      {assembly.minutesSentAt && <SentBanner sentAt={assembly.minutesSentAt} />}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Delibere</CardTitle>
        </CardHeader>
        <CardContent>
          <ResolutionsList resolutions={assembly.resolutions} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Discussione per punto</CardTitle>
        </CardHeader>
        <CardContent>
          <AgendaNotesList agendaItems={assembly.agendaItems} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Testo Personalizzato</CardTitle>
        </CardHeader>
        <CardContent>
          <TextareaField
            label="Note aggiuntive (opzionale)"
            value={customText}
            placeholder="Aggiungi note al verbale..."
            maxLength={MINUTES_TEXT_MAX}
            onChange={(e) => {
              onCustomText(e.target.value);
            }}
            textareaClassName="min-h-[100px]"
          />
        </CardContent>
      </Card>

      <ResolutionsMailToggle checked={includeResolutions} disabled={alreadySent} onChange={setIncludeResolutions} />

      <VerbaleActions
        busy={busy}
        alreadySent={alreadySent}
        onGenerate={() => {
          handle(() => minutesAction(assemblyId, 'generate', customText));
        }}
        onSend={() => {
          handle(() => minutesAction(assemblyId, 'send', customText, includeResolutions).then(onSent));
        }}
      />
    </div>
  );
}

function ResolutionsMailToggle({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}): ReactElement {
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => {
          onChange(v === true);
        }}
      />
      Includi l&apos;elenco delle delibere nella mail
    </label>
  );
}

function VerbaleActions({
  busy,
  alreadySent,
  onGenerate,
  onSend,
}: {
  busy: boolean;
  alreadySent: boolean;
  onGenerate: () => void;
  onSend: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <Button variant="outline" className="w-full sm:w-auto" disabled={busy} onClick={onGenerate}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        Genera PDF
      </Button>
      <Button className="w-full sm:w-auto" disabled={busy || alreadySent} onClick={onSend}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {alreadySent ? 'Verbale già inviato' : 'Invia verbale'}
      </Button>
    </div>
  );
}

async function minutesAction(
  assemblyId: string,
  action: 'generate' | 'send',
  customText: string,
  includeResolutions = false,
): Promise<void> {
  if (action === 'generate') {
    await apiPostDownload(`/assemblies/${assemblyId}/minutes/generate`, { customText }, 'verbale.pdf');
    toast.success('Verbale scaricato');
    return;
  }
  const result = await api<{ sent: number; skipped: number }>(`/assemblies/${assemblyId}/minutes/send`, {
    method: 'POST',
    body: JSON.stringify({ customText, includeResolutions }),
  });
  if (result.skipped > 0) {
    toast.warning(`Verbale inviato a ${String(result.sent)} partecipanti, ${String(result.skipped)} non raggiunti`);
  } else {
    toast.success(`Verbale inviato a ${String(result.sent)} partecipanti`);
  }
}
