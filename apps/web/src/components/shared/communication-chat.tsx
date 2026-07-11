'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Send, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { CommunicationMessageDto, CreateCommunicationMessageDto } from '@civicozero/shared/dto/communications';

interface Props {
  communicationId: string;
  currentUserId: string;
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function useMessages(communicationId: string): {
  messages: CommunicationMessageDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [messages, setMessages] = useState<CommunicationMessageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<CommunicationMessageDto[]>(`/communications/${communicationId}/messages`);
      setMessages(res);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [communicationId]);
  useEffect(() => {
    void load();
  }, [load]);
  return { messages, loading, reload: load };
}

function MessageBubble({ message, isOwn }: { message: CommunicationMessageDto; isOwn: boolean }): ReactElement {
  return (
    <div className={cn('flex flex-col gap-1', isOwn ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[85%] sm:max-w-[75%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap',
          isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted',
        )}
      >
        {message.body}
      </div>
      <p className="text-[10px] text-muted-foreground px-2">
        {isOwn ? 'Tu' : message.senderName} · {fmtTime(message.createdAt)}
      </p>
    </div>
  );
}

function ChatList({
  messages,
  currentUserId,
  loading,
}: {
  messages: CommunicationMessageDto[];
  currentUserId: string;
  loading: boolean;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-4">Nessun messaggio. Scrivi il primo.</p>;
  }
  return (
    <div className="space-y-3 max-h-[400px] overflow-y-auto py-2">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} isOwn={m.senderId === currentUserId} />
      ))}
    </div>
  );
}

function ChatComposer({
  body,
  setBody,
  onSend,
  sending,
}: {
  body: string;
  setBody: (v: string) => void;
  onSend: () => void;
  sending: boolean;
}): ReactElement {
  const canSend = body.trim().length > 0 && !sending;
  return (
    <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t">
      <Textarea
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
        }}
        placeholder="Scrivi un messaggio..."
        rows={2}
        className="resize-none flex-1"
      />
      <Button onClick={onSend} disabled={!canSend} className="sm:self-end">
        {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
        Invia
      </Button>
    </div>
  );
}

export function CommunicationChat({ communicationId, currentUserId }: Props): ReactElement {
  const { messages, loading, reload } = useMessages(communicationId);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const send = async (): Promise<void> => {
    const trimmed = body.trim();
    if (trimmed.length === 0) {
      return;
    }
    setSending(true);
    try {
      const payload: CreateCommunicationMessageDto = { body: trimmed };
      await api(`/communications/${communicationId}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setBody('');
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Errore invio messaggio');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <MessageSquare className="h-5 w-5" />
          Discussione
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ChatList messages={messages} currentUserId={currentUserId} loading={loading} />
        <ChatComposer
          body={body}
          setBody={setBody}
          onSend={() => {
            void send();
          }}
          sending={sending}
        />
      </CardContent>
    </Card>
  );
}
