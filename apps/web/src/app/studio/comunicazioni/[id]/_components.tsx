'use client';

import { type ReactElement } from 'react';
import { Send, CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

export interface Recipient {
  condominoId: string;
  condominoName: string;
  status: 'pending' | 'sent' | 'failed';
}

export interface CommunicationDetail {
  id: string;
  subject: string;
  body: string;
  buildingName: string;
  status: 'draft' | 'approved' | 'queued' | 'sent' | 'cancelled';
  recipientCount: number;
  recipients: Recipient[];
  sentDate?: string;
  createdAt: string;
  attachmentIds?: string[];
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Bozza',
  approved: 'Approvata',
  queued: 'In coda',
  sent: 'Inviata',
  cancelled: 'Annullata',
};

export const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  approved: 'bg-blue-100 text-blue-700',
  queued: 'bg-yellow-100 text-yellow-700',
  sent: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

function ActionButton({
  loading,
  loadingKey,
  icon: Icon,
  label,
  onClick,
  variant,
}: {
  loading: string | null;
  loadingKey: string;
  icon: typeof Send;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'destructive';
}): ReactElement {
  const isLoading = loading === loadingKey;
  return (
    <Button variant={variant} onClick={onClick} disabled={loading !== null}>
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Icon className="h-4 w-4 mr-2" />}
      {label}
    </Button>
  );
}

export function DetailActions({
  comm,
  loading,
  onApprove,
  onSend,
  onCancel,
}: {
  comm: CommunicationDetail;
  loading: string | null;
  onApprove: () => void;
  onSend: () => void;
  onCancel: () => void;
}): ReactElement {
  const isDraft = comm.status === 'draft';
  const isApproved = comm.status === 'approved';
  const canCancel = isDraft || isApproved;

  if (!canCancel) {
    return <></>;
  }

  return (
    <div className="flex gap-2">
      {isDraft && (
        <ActionButton loading={loading} loadingKey="approve" icon={CheckCircle2} label="Approva" onClick={onApprove} />
      )}
      {(isDraft || isApproved) && (
        <ActionButton
          loading={loading}
          loadingKey="send"
          icon={Send}
          label={`${isDraft ? 'Approva e ' : ''}Invia (${String(comm.recipientCount)})`}
          onClick={onSend}
        />
      )}
      <ActionButton
        loading={loading}
        loadingKey="cancel"
        icon={Trash2}
        label="Annulla"
        onClick={onCancel}
        variant="destructive"
      />
    </div>
  );
}

function RecipientStatusBadge({ status }: { status: string }): ReactElement {
  const config: Record<string, { label: string; color: string }> = {
    pending: { label: 'In attesa', color: 'bg-gray-100 text-gray-700' },
    sent: { label: 'Inviata', color: 'bg-emerald-100 text-emerald-700' },
    failed: { label: 'Fallita', color: 'bg-red-100 text-red-700' },
  };
  const c = config[status] ?? { label: 'In attesa', color: 'bg-gray-100 text-gray-700' };
  return <Badge className={c.color}>{c.label}</Badge>;
}

export function InfoCard({ comm }: { comm: CommunicationDetail }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Info</CardTitle>
          <Badge className={STATUS_COLORS[comm.status]}>{STATUS_LABELS[comm.status]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <span className="text-muted-foreground">Immobile:</span> {comm.buildingName}
        </div>
        <div>
          <span className="text-muted-foreground">Destinatari:</span> {comm.recipientCount}
        </div>
        <div>
          <span className="text-muted-foreground">Creata:</span> {new Date(comm.createdAt).toLocaleDateString('it-IT')}
        </div>
        {comm.sentDate && (
          <div>
            <span className="text-muted-foreground">Inviata:</span>{' '}
            {new Date(comm.sentDate).toLocaleDateString('it-IT')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const RECIPIENT_COLUMNS: DataListColumn<Recipient>[] = [
  { header: 'Nome', cell: (r) => <span className="font-medium">{r.condominoName}</span> },
  { header: 'Stato', cell: (r) => <RecipientStatusBadge status={r.status} /> },
];

export function RecipientsTable({ recipients, count }: { recipients: Recipient[]; count: number }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Destinatari ({count})</CardTitle>
      </CardHeader>
      <CardContent>
        <DataList
          data={recipients}
          columns={RECIPIENT_COLUMNS}
          renderMobile={(r) => (
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium truncate">{r.condominoName}</span>
              <RecipientStatusBadge status={r.status} />
            </div>
          )}
          rowKey={(r) => r.condominoId}
        />
      </CardContent>
    </Card>
  );
}
