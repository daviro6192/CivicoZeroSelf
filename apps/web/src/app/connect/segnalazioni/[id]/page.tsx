'use client';

import { type ReactElement, use, useState, useEffect, useCallback } from 'react';
import { StatusBadge } from '@/components/shared/status-badge';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { useAuth } from '@/context/auth-context';

import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';
import { TicketInfoCard, TicketDescriptionCard, TicketMessagesCard } from './_components';

interface Props {
  params: Promise<{ id: string }>;
}

interface TicketState {
  ticket: TicketResponseDto | null;
  loading: boolean;
  reload: () => Promise<void>;
}

function useTicket(id: string): TicketState {
  const [ticket, setTicket] = useState<TicketResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const t = await api<TicketResponseDto>(`/tickets/${id}`);
      setTicket(t);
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

async function postReplyWithFiles(ticketId: string, body: string, files: File[]): Promise<void> {
  const created = await api<{ id: string }>(`/tickets/${ticketId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);
    await api(`/tickets/${ticketId}/messages/${created.id}/attachments/upload`, {
      method: 'POST',
      body: formData,
    });
  }
}

export default function TicketDetailPage({ params }: Props): ReactElement {
  const { id } = use(params);
  const auth = useAuth();
  const { ticket, loading, reload } = useTicket(id);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const handleSend = useCallback(async () => {
    if (!reply.trim()) {
      return;
    }
    setSending(true);
    try {
      await postReplyWithFiles(id, reply, files);
      setReply('');
      setFiles([]);
      await reload();
    } catch {
    } finally {
      setSending(false);
    }
  }, [id, reply, files, reload]);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }

  if (!ticket) {
    return (
      <div className="space-y-8">
        <PageHeader title="Segnalazione non trovata" />
        <p className="text-lg text-muted-foreground">Non esiste.</p>
      </div>
    );
  }

  const isClosed = ticket.status === 'risolto';

  return (
    <div className="space-y-6">
      <PageHeader
        title={ticket.title}
        breadcrumbs={[{ label: 'Segnalazioni', href: '/connect/segnalazioni' }, { label: ticket.title }]}
        actions={<StatusBadge status={ticket.status} />}
      />
      <TicketInfoCard ticket={ticket} />
      <TicketDescriptionCard description={ticket.description} />
      <TicketMessagesCard
        ticket={ticket}
        currentUserId={auth.user?.id ?? ''}
        reply={reply}
        setReply={setReply}
        isClosed={isClosed}
        onSend={() => void handleSend()}
        sending={sending}
        files={files}
        setFiles={setFiles}
      />
    </div>
  );
}
