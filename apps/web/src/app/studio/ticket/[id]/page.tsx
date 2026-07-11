'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MessageSquare, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { api } from '@/lib/api-client';
import { TicketDetailsCard, TicketActionsCard, TicketTimelineCard, TicketReplyCard } from './_components';
import { SupplierAssignmentCard } from './_supplier-assignment';

interface TicketMessageAttachmentApi {
  id: string;
  documentId: string;
  name: string;
  mimeType: string;
  size: number;
  addedAt: string;
}

interface TicketMessageApi {
  id: string;
  body: string;
  createdAt: string;
  senderName: string;
  attachments?: TicketMessageAttachmentApi[];
}

interface TicketApi {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'aperto' | 'in_lavorazione' | 'risolto' | 'completato';
  priority: string;
  buildingId: string;
  buildingName: string;
  condominoId: string;
  condominoName: string;
  assignedTo?: string;
  assignedToName?: string;
  assignedSupplierId?: string;
  assignedSupplierName?: string;
  messages?: TicketMessageApi[];
  createdAt: string;
  updatedAt: string;
}

function useTicketData(id: string): { ticket: TicketApi | null; loading: boolean; reload: () => Promise<void> } {
  const [ticket, setTicket] = useState<TicketApi | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<TicketApi>(`/tickets/${id}`);
      setTicket(result);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ticket, loading, reload: load };
}

async function uploadAttachments(ticketId: string, messageId: string, files: File[]): Promise<void> {
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);
    await api(`/tickets/${ticketId}/messages/${messageId}/attachments/upload`, { method: 'POST', body: formData });
  }
}

function useTicketActions(
  id: string,
  reload: () => Promise<void>,
): {
  handleStatusChange: (s: TicketApi['status']) => Promise<void>;
  handleSendMessage: (body: string, files: File[]) => Promise<void>;
} {
  const handleStatusChange = useCallback(
    async (newStatus: TicketApi['status']) => {
      try {
        await api(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
        toast.success('Stato aggiornato');
        await reload();
      } catch {}
    },
    [id, reload],
  );

  const handleSendMessage = useCallback(
    async (body: string, files: File[]) => {
      const created = await api<{ id: string }>(`/tickets/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      if (files.length > 0) {
        await uploadAttachments(id, created.id, files);
      }
      toast.success('Messaggio inviato');
      await reload();
    },
    [id, reload],
  );

  return { handleStatusChange, handleSendMessage };
}

export default function TicketDetailPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { ticket, loading, reload } = useTicketData(params.id);
  const [status, setStatus] = useState<TicketApi['status']>('aperto');
  const [replyText, setReplyText] = useState('');
  const { handleStatusChange, handleSendMessage } = useTicketActions(params.id, reload);
  const ctxPrefix = useContextBreadcrumbPrefix();

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
    }
  }, [ticket]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!ticket) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Ticket non trovato"
        actionLabel="Torna ai Ticket"
        onAction={() => {
          router.push('/studio/ticket');
        }}
      />
    );
  }
  return (
    <div>
      <PageHeader
        title={ticket.title}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: ticket.title }]
            : [{ label: 'Ticket', href: '/studio/ticket' }, { label: ticket.title }]
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              router.push('/studio/ticket');
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Indietro
          </Button>
        }
      />
      <TicketDetailContent
        ticket={ticket}
        status={status}
        onStatusChange={handleStatusChange}
        replyText={replyText}
        setReplyText={setReplyText}
        onSendMessage={handleSendMessage}
        onReload={reload}
      />
    </div>
  );
}

function TicketDetailContent({
  ticket,
  status,
  onStatusChange,
  replyText,
  setReplyText,
  onSendMessage,
  onReload,
}: {
  ticket: TicketApi;
  status: TicketApi['status'];
  onStatusChange: (s: TicketApi['status']) => Promise<void>;
  replyText: string;
  setReplyText: React.Dispatch<React.SetStateAction<string>>;
  onSendMessage: (body: string, files: File[]) => Promise<void>;
  onReload: () => Promise<void>;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-6">
        <TicketDetailsCard
          condominoName={ticket.condominoName}
          buildingName={ticket.buildingName}
          category={ticket.category}
          priority={ticket.priority}
          status={status}
          createdAt={ticket.createdAt}
        />
        <TicketActionsCard status={status} onStatusChange={onStatusChange} />
        <SupplierAssignmentCard
          ticketId={ticket.id}
          currentSupplierId={ticket.assignedSupplierId}
          currentSupplierName={ticket.assignedSupplierName}
          onSaved={onReload}
        />
      </div>
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Descrizione</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">{ticket.description}</p>
          </CardContent>
        </Card>
        <TicketTimelineCard messages={ticket.messages ?? []} />
        <TicketReplyCard replyText={replyText} onReplyChange={setReplyText} onSend={onSendMessage} />
      </div>
    </div>
  );
}
