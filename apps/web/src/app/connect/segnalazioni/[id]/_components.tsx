import { type ReactElement } from 'react';
import { Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  AttachmentsPicker,
  MessageAttachmentsView,
  type TicketMessageAttachment,
  UploadInProgressBadge,
} from '@/components/shared/ticket-attachments';
import { TICKET_MESSAGE_MAX } from '@/lib/validators';

const priorityVariant: Record<string, 'destructive' | 'default' | 'secondary'> = {
  alta: 'destructive',
  media: 'default',
  bassa: 'secondary',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

interface Ticket {
  status: string;
  category: string;
  priority: string;
  createdAt: string;
  description: string;
  condominoId: string;
  messages?: {
    id: string;
    senderId: string;
    senderName: string;
    body: string;
    createdAt: string;
    attachments?: TicketMessageAttachment[];
  }[];
}

export function TicketInfoCard({ ticket }: { ticket: Ticket }): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Stato</p>
            <StatusBadge status={ticket.status} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Categoria</p>
            <Badge variant="secondary">{ticket.category}</Badge>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Priorità</p>
            <Badge variant={priorityVariant[ticket.priority] ?? 'secondary'}>{ticket.priority}</Badge>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Data apertura</p>
            <p className="text-sm font-medium">{new Date(ticket.createdAt).toLocaleDateString('it-IT')}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TicketDescriptionCard({ description }: { description: string }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Descrizione</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </CardContent>
    </Card>
  );
}

interface TicketMessagesCardProps {
  ticket: Ticket;
  currentUserId: string;
  reply: string;
  setReply: (v: string) => void;
  isClosed: boolean;
  onSend: () => void;
  sending: boolean;
  files: File[];
  setFiles: (files: File[]) => void;
}

export function TicketMessagesCard({
  ticket,
  currentUserId,
  reply,
  setReply,
  isClosed,
  onSend,
  sending,
  files,
  setFiles,
}: TicketMessagesCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Messaggi</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {(ticket.messages ?? []).map((msg) => {
          const isUser = msg.senderId === currentUserId;
          return (
            <div key={msg.id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="text-xs">{getInitials(msg.senderName)}</AvatarFallback>
              </Avatar>
              <div className={`max-w-[80%] min-w-0 ${isUser ? 'items-end' : ''}`}>
                <div
                  className={`rounded-2xl px-4 py-3 ${isUser ? 'bg-primary text-primary-foreground rounded-tr-md' : 'bg-muted rounded-tl-md'}`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.body}</p>
                </div>
                <MessageAttachmentsView attachments={msg.attachments ?? []} />
                <div className={`flex items-center gap-2 mt-1 ${isUser ? 'justify-end' : ''}`}>
                  <p className="text-xs text-muted-foreground">{msg.senderName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(msg.createdAt).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {!isClosed && (
          <div className="pt-2 border-t space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="Scrivi un messaggio..."
                value={reply}
                onChange={(e) => {
                  setReply(e.target.value);
                }}
                disabled={sending}
                maxLength={TICKET_MESSAGE_MAX}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && reply.trim()) {
                    onSend();
                  }
                }}
              />
              <Button disabled={!reply.trim() || sending} onClick={onSend}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <AttachmentsPicker files={files} onChange={setFiles} disabled={sending} />
            <UploadInProgressBadge status={{ uploading: sending && files.length > 0, errors: [] }} />
          </div>
        )}

        {isClosed && (
          <div className="text-center py-3 border-t">
            <p className="text-xs text-muted-foreground">Segnalazione chiusa. Non e possibile inviare messaggi.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
