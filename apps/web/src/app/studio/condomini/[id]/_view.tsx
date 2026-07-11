'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Pencil, Loader2, Trash2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import type { BreadcrumbCrumb } from '@/hooks/use-context-breadcrumb';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { CondominoResponseDto, CondominoUnitDto } from '@civicozero/shared/dto/condomini';

function primaryUnitProps(primary: CondominoUnitDto | undefined): {
  unitFloor?: number;
  unitNumber?: string;
  unitType?: string;
  unitTitolo?: string;
  unitIsMain?: boolean;
} {
  if (!primary) {
    return {};
  }
  return {
    unitFloor: primary.floor,
    unitNumber: primary.unitNumber,
    unitType: primary.type,
    unitTitolo: primary.titolo,
    unitIsMain: primary.isMain,
  };
}
import {
  CondominoInfoCard,
  OtherUnitsCard,
  PaymentSummaryCards,
  RatesTable,
  TicketList,
  sumOwnedMillesimi,
} from './_components';

interface RateItem {
  id: string;
  year: number;
  quarter: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
}

interface TicketItem {
  id: string;
  title: string;
  category: string;
  status: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface CondominoData {
  condomino: CondominoResponseDto | null;
  rates: RateItem[];
  tickets: TicketItem[];
  loading: boolean;
}

function useCondominoData(condominoId: string): CondominoData {
  const [data, setData] = useState<Omit<CondominoData, 'loading'>>({
    condomino: null,
    rates: [],
    tickets: [],
  });
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const c = await api<CondominoResponseDto>(`/condomini/${condominoId}`);
      const empty = { data: [] as unknown[] };
      const [r, t] = await Promise.all([
        api<PaginatedResponse<RateItem>>(`/condomini/${condominoId}/rates?limit=100`).catch(
          () => empty as PaginatedResponse<RateItem>,
        ),
        api<PaginatedResponse<TicketItem>>(`/tickets?condominoId=${condominoId}&limit=100`).catch(
          () => empty as PaginatedResponse<TicketItem>,
        ),
      ]);
      setData({
        condomino: c,
        rates: r.data,
        tickets: t.data,
      });
    } catch {
    } finally {
      setLoading(false);
    }
  }, [condominoId]);
  useEffect(() => {
    void load();
  }, [load]);
  return { ...data, loading };
}

interface PageActionsProps {
  condominoId: string;
  onInvite: () => Promise<void>;
  onDelete: () => Promise<void>;
}

function PageActions({ condominoId, onInvite, onDelete }: PageActionsProps): ReactElement {
  return (
    <div className="flex gap-2">
      <Link href={`/studio/condomini/${condominoId}/modifica`}>
        <Button variant="outline" size="sm" aria-label="Modifica">
          <Pencil className="h-3.5 w-3.5 sm:mr-2" />
          <span className="hidden sm:inline">Modifica</span>
        </Button>
      </Link>
      <Button
        variant="outline"
        size="sm"
        aria-label="Invia Invito"
        onClick={() => {
          void onInvite();
        }}
      >
        <Send className="h-3.5 w-3.5 sm:mr-2" />
        <span className="hidden sm:inline">Invia Invito</span>
      </Button>
      <Button
        variant="destructive"
        size="sm"
        aria-label="Elimina"
        onClick={() => {
          void onDelete();
        }}
      >
        <Trash2 className="h-3.5 w-3.5 sm:mr-2" />
        <span className="hidden sm:inline">Elimina</span>
      </Button>
    </div>
  );
}

interface CondominoDetailViewProps {
  condominoId: string;
  ctxPrefix: BreadcrumbCrumb[] | null;
}

function useCondominoActions(condominoId: string): {
  confirmDelete: boolean;
  setConfirmDelete: (v: boolean) => void;
  requestDelete: () => Promise<void>;
  performDelete: () => Promise<void>;
  handleInvite: () => Promise<void>;
} {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const requestDelete = useCallback(() => {
    setConfirmDelete(true);
    return Promise.resolve();
  }, []);

  const performDelete = useCallback(async () => {
    try {
      await api(`/condomini/${condominoId}`, { method: 'DELETE' });
      toast.success('Condomino eliminato');
      router.push('/studio/condomini');
    } catch {}
  }, [condominoId, router]);

  const handleInvite = useCallback(async () => {
    try {
      await api(`/condomini/${condominoId}/invite`, { method: 'POST', body: JSON.stringify({ sendEmail: true }) });
      toast.success('Invito inviato con successo');
    } catch {}
  }, [condominoId]);

  return { confirmDelete, setConfirmDelete, requestDelete, performDelete, handleInvite };
}

export function CondominoDetailView({ condominoId, ctxPrefix }: CondominoDetailViewProps): ReactElement {
  const { condomino, rates, tickets, loading } = useCondominoData(condominoId);
  const { confirmDelete, setConfirmDelete, requestDelete, performDelete, handleInvite } =
    useCondominoActions(condominoId);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!condomino) {
    return <EmptyState icon={User} title="Condomino non trovato" />;
  }

  const fullName = `${condomino.firstName} ${condomino.lastName}`;
  const totalPaid = rates.filter((r) => r.status === 'paid').reduce((s, r) => s + r.amount, 0);
  const totalUnpaid = rates.filter((r) => r.status !== 'paid').reduce((s, r) => s + r.amount, 0);
  const millesimi = sumOwnedMillesimi(condomino.units);
  const primaryProps = primaryUnitProps(condomino.units[0]);

  return (
    <div>
      <PageHeader
        title={fullName}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: fullName }]
            : [{ label: 'Condomini', href: '/studio/condomini' }, { label: fullName }]
        }
        actions={<PageActions condominoId={condominoId} onInvite={handleInvite} onDelete={requestDelete} />}
      />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <CondominoInfoCard
          firstName={condomino.firstName}
          lastName={condomino.lastName}
          email={condomino.email}
          phone={condomino.phone ?? ''}
          millesimi={millesimi}
          buildingName={condomino.buildingName}
          {...primaryProps}
          isDelinquent={false}
          sharingMethod={condomino.sharingMethod}
          ibans={condomino.ibans}
        />
        <PaymentSummaryCards totalPaid={totalPaid} totalUnpaid={totalUnpaid} />
      </div>
      <div className="grid grid-cols-1 gap-6">
        {condomino.units.length > 0 && <OtherUnitsCard units={condomino.units} />}
        <RatesTable rates={rates} />
        <TicketList tickets={tickets} />
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Eliminare ${fullName}?`}
        description="L'azione è irreversibile. Tutti i dati associati al condomino verranno persi."
        confirmLabel="Conferma elimina"
        destructive
        onConfirm={() => {
          void performDelete();
        }}
      />
    </div>
  );
}
