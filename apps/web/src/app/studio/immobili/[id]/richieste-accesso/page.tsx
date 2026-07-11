'use client';

import { type ReactElement, useState } from 'react';
import { useParams } from 'next/navigation';
import { Inbox, Check, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { formatDateTime } from '@civicozero/shared/utils/date';
import { ApproveDialog, RejectDialog, type AccessRequestRow } from './_components';

const STATUS_OPTIONS = [
  { value: 'pending', label: 'In attesa' },
  { value: 'approved', label: 'Approvate' },
  { value: 'rejected', label: 'Rifiutate' },
  { value: 'all', label: 'Tutte' },
];

interface RequestFilters extends Record<string, string | undefined> {
  status: string;
}

export default function RichiesteAccessoPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const buildingId = params.id;
  const [approveTarget, setApproveTarget] = useState<AccessRequestRow | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AccessRequestRow | null>(null);

  const { data, total, page, limit, totalPages, hasNext, hasPrev, filters, setFilter, setPage, reload } =
    usePaginatedQuery<AccessRequestRow, RequestFilters>({
      endpoint: `/buildings/${buildingId}/access-requests`,
      initialFilters: { status: 'pending' },
      errorMessage: 'Errore nel caricamento delle richieste',
    });

  return (
    <div>
      <PageHeader
        title="Richieste di accesso"
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: 'Dettaglio', href: `/studio/immobili/${buildingId}` },
          { label: 'Richieste di accesso' },
        ]}
      />
      <div className="space-y-4">
        <HeaderActions
          status={filters.status}
          onStatusChange={(v) => {
            setFilter('status', v);
          }}
        />
        {data.length === 0 ? (
          <EmptyState icon={Inbox} title="Nessuna richiesta" />
        ) : (
          <>
            <RequestsList rows={data} onApprove={setApproveTarget} onReject={setRejectTarget} />
            <PaginationControls
              page={page}
              totalPages={totalPages}
              total={total}
              limit={limit}
              hasNext={hasNext}
              hasPrev={hasPrev}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
      <ApproveDialog
        open={Boolean(approveTarget)}
        onOpenChange={(v) => {
          if (!v) {
            setApproveTarget(null);
          }
        }}
        request={approveTarget}
        buildingId={buildingId}
        onApproved={() => {
          void reload();
        }}
      />
      <RejectDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(v) => {
          if (!v) {
            setRejectTarget(null);
          }
        }}
        request={rejectTarget}
        onRejected={() => {
          void reload();
        }}
      />
    </div>
  );
}

function HeaderActions({
  status,
  onStatusChange,
}: {
  status: string;
  onStatusChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="flex-1 min-w-0">
      <ComboSelect label="Stato" value={status} onChange={onStatusChange} options={STATUS_OPTIONS} />
    </div>
  );
}

function StatusBadge({ status }: { status: AccessRequestRow['status'] }): ReactElement {
  if (status === 'pending') {
    return <Badge variant="outline">In attesa</Badge>;
  }
  if (status === 'approved') {
    return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Approvata</Badge>;
  }
  return <Badge variant="destructive">Rifiutata</Badge>;
}

function RequestsList({
  rows,
  onApprove,
  onReject,
}: {
  rows: AccessRequestRow[];
  onApprove: (r: AccessRequestRow) => void;
  onReject: (r: AccessRequestRow) => void;
}): ReactElement {
  return (
    <Card>
      <CardContent className="p-0">
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.id}>
              <RequestRow row={r} onApprove={onApprove} onReject={onReject} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function RequestRow({
  row,
  onApprove,
  onReject,
}: {
  row: AccessRequestRow;
  onApprove: (r: AccessRequestRow) => void;
  onReject: (r: AccessRequestRow) => void;
}): ReactElement {
  return (
    <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium">
            {row.firstName} {row.lastName}
          </p>
          <StatusBadge status={row.status} />
        </div>
        <p className="text-sm text-muted-foreground truncate">{row.email}</p>
        {row.unitLabel ? <p className="text-xs text-muted-foreground">Unità indicata: {row.unitLabel}</p> : null}
        {row.notes ? <p className="text-xs text-muted-foreground">Note: {row.notes}</p> : null}
        <p className="text-xs text-muted-foreground">Inviata il {formatDateTime(row.createdAt)}</p>
        {row.processedByName ? (
          <p className="text-xs text-muted-foreground">
            Gestita da {row.processedByName}
            {row.processedAt ? ` il ${formatDateTime(row.processedAt)}` : ''}
          </p>
        ) : null}
        {row.rejectionReason ? <p className="text-xs text-destructive">Motivo rifiuto: {row.rejectionReason}</p> : null}
      </div>
      {row.status === 'pending' && (
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onReject(row);
            }}
          >
            <X className="h-4 w-4 mr-1.5" aria-hidden />
            Rifiuta
          </Button>
          <Button
            size="sm"
            onClick={() => {
              onApprove(row);
            }}
          >
            <Check className="h-4 w-4 mr-1.5" aria-hidden />
            Approva
          </Button>
        </div>
      )}
    </div>
  );
}
