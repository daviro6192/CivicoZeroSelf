'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { DetailActions, InfoCard, RecipientsTable, STATUS_LABELS, type CommunicationDetail } from './_components';
import { CommunicationAttachmentsCard } from '@/components/shared/communication-attachments-card';
import { CommunicationChat } from '@/components/shared/communication-chat';
import { useAuth } from '@/context/auth-context';

function useCommDetail(id: string): {
  comm: CommunicationDetail | null;
  loading: string | null;
  action: (path: string, label: string, key: string) => Promise<void>;
} {
  const [comm, setComm] = useState<CommunicationDetail | null>(null);
  const [loading, setLoading] = useState<string | null>('load');

  const load = useCallback(async (): Promise<void> => {
    try {
      setComm(await api<CommunicationDetail>(`/communications/${id}`));
    } catch {
    } finally {
      setLoading(null);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const action = useCallback(
    async (path: string, label: string, key: string): Promise<void> => {
      setLoading(key);
      try {
        await api(`/communications/${id}/${path}`, { method: 'PATCH' });
        toast.success(label);
        await load();
      } catch {
      } finally {
        setLoading(null);
      }
    },
    [id, load],
  );

  return { comm, loading, action };
}

export default function CommunicationDetailPage(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { comm, loading, action } = useCommDetail(id);

  if (loading === 'load' || !comm) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const statusLabel = STATUS_LABELS[comm.status] ?? comm.status;

  return (
    <div className="space-y-6">
      <PageHeader
        title={comm.subject}
        description={`${comm.buildingName} \u2014 ${statusLabel}`}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                router.push('/studio/comunicazioni');
              }}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Indietro
            </Button>
            <DetailActions
              comm={comm}
              loading={loading}
              onApprove={() => {
                void action('approve', 'Comunicazione approvata', 'approve');
              }}
              onSend={() => {
                void action('approve-send', 'Comunicazione inviata', 'send');
              }}
              onCancel={() => {
                void action('cancel', 'Comunicazione annullata', 'cancel');
              }}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Contenuto</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: comm.body }} />
          </CardContent>
        </Card>
        <InfoCard comm={comm} />
      </div>

      <CommunicationAttachmentsCard attachmentIds={comm.attachmentIds ?? []} />
      {user && <CommunicationChat communicationId={comm.id} currentUserId={user.id} />}
      <RecipientsTable recipients={comm.recipients} count={comm.recipientCount} />
    </div>
  );
}
