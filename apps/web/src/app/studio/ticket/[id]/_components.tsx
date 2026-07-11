import { type ReactElement, type Dispatch, type SetStateAction, useState } from 'react';
import { Clock, Send, UserCheck, CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  AttachmentsPicker,
  MessageAttachmentsView,
  type TicketMessageAttachment,
  UploadInProgressBadge,
} from '@/components/shared/ticket-attachments';
import { TICKET_MESSAGE_MAX } from '@/lib/validators';

const priorityVariant: Record<string, 'destructive' | 'outline' | 'secondary'> = {
  alta: 'destructive',
  media: 'outline',
  bassa: 'secondary',
};

interface TicketDetailsCardProps {
  condominoName: string;
  buildingName: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

export function TicketDetailsCard({
  condominoName,
  buildingName,
  category,
  priority,
  status,
  createdAt,
}: TicketDetailsCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dettagli</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-4">
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Condomino</dt>
            <dd className="text-sm">{condominoName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Immobile</dt>
            <dd className="text-sm">{buildingName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Categoria</dt>
            <dd>
              <Badge variant="secondary">{category}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Priorità</dt>
            <dd>
              <Badge variant={priorityVariant[priority] ?? 'secondary'}>{priority}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Stato</dt>
            <dd>
              <StatusBadge status={status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground uppercase mb-1">Data apertura</dt>
            <dd className="text-sm">{new Date(createdAt).toLocaleDateString('it-IT')}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

interface TicketActionsCardProps {
  status: string;
  onStatusChange: (status: 'aperto' | 'in_lavorazione' | 'risolto' | 'completato') => Promise<void>;
}

export function TicketActionsCard({ status, onStatusChange }: TicketActionsCardProps): ReactElement | null {
  const [updating, setUpdating] = useState(false);

  async function handleChange(newStatus: 'aperto' | 'in_lavorazione' | 'risolto' | 'completato'): Promise<void> {
    setUpdating(true);
    try {
      await onStatusChange(newStatus);
    } finally {
      setUpdating(false);
    }
  }

  if (status !== 'aperto' && status !== 'in_lavorazione') {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Azioni</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {status === 'aperto' && (
          <Button
            className="w-full"
            disabled={updating}
            onClick={() => {
              void handleChange('in_lavorazione');
            }}
          >
            {updating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserCheck className="h-4 w-4 mr-2" />}
            Prendi in Carico
          </Button>
        )}
        {status === 'in_lavorazione' && (
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            disabled={updating}
            onClick={() => {
              void handleChange('risolto');
            }}
          >
            {updating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Risolvi
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

interface Message {
  id: string;
  body: string;
  createdAt: string;
  senderName: string;
  attachments?: TicketMessageAttachment[];
}

interface TicketTimelineCardProps {
  messages: Message[];
}

export function TicketTimelineCard({ messages }: TicketTimelineCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cronologia</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-0">
          {messages.map((msg, i) => (
            <div key={msg.id} className="flex gap-4 pb-6 last:pb-0">
              <div className="flex flex-col items-center">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                {i < messages.length - 1 && <div className="w-px flex-1 bg-muted mt-1" />}
              </div>
              <div className="pt-1 flex-1 min-w-0">
                <p className="text-sm font-medium whitespace-pre-wrap break-words">{msg.body}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {new Date(msg.createdAt).toLocaleDateString('it-IT')} &middot; {msg.senderName}
                </p>
                <MessageAttachmentsView attachments={msg.attachments ?? []} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface TicketReplyCardProps {
  replyText: string;
  onReplyChange: Dispatch<SetStateAction<string>>;
  onSend: (body: string, files: File[]) => Promise<void>;
}

export function TicketReplyCard({ replyText, onReplyChange, onSend }: TicketReplyCardProps): ReactElement {
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  async function handleSend(): Promise<void> {
    const text = replyText.trim();
    if (!text) {
      return;
    }
    setSending(true);
    setErrors([]);
    try {
      await onSend(text, files);
      onReplyChange('');
      setFiles([]);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Errore']);
    } finally {
      setSending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rispondi</CardTitle>
      </CardHeader>
      <CardContent>
        <Textarea
          value={replyText}
          onChange={(e) => {
            onReplyChange(e.target.value);
          }}
          placeholder="Scrivi una risposta..."
          className="min-h-[80px] mb-3"
          maxLength={TICKET_MESSAGE_MAX}
        />
        <AttachmentsPicker files={files} onChange={setFiles} disabled={sending} />
        <UploadInProgressBadge status={{ uploading: sending && files.length > 0, errors }} />
        <div className="flex justify-end mt-3">
          <Button
            disabled={!replyText.trim() || sending}
            onClick={() => {
              void handleSend();
            }}
          >
            {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            Invia
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
