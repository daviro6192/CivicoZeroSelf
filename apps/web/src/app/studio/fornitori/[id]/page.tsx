'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Star, Loader2, Pencil, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/shared/page-header';
import { SupplierRatingsCard } from '@/components/shared/supplier-ratings-card';
import { SUPPLIER_CATEGORY_LABELS, labelFor } from '@/lib/enum-labels';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { SupplierInfoSection, SupplierMaintenanceSection, SupplierPaymentsSection } from './_components';
import { SupplierBuildingsSection } from './supplier-buildings-section';

interface SupplierDetail {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  iban?: string;
  address?: string;
  category: string;
  rating?: number;
  ratingsCount: number;
  jobsCompleted: number;
  buildings?: { id: string; name: string }[];
}

interface MaintenanceItem {
  id: string;
  title: string;
  buildingName: string;
  status: string;
  cost?: number | null;
}

interface TransactionItem {
  id: string;
  date: string;
  amount: number;
  status: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface SupplierData {
  supplier: SupplierDetail | null;
  maintenances: MaintenanceItem[];
  transactions: TransactionItem[];
  loading: boolean;
  reload: () => Promise<void>;
}

function useSupplierData(supplierId: string): SupplierData {
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [maintenances, setMaintenances] = useState<MaintenanceItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [supRes, maintRes, txRes] = await Promise.all([
        api<SupplierDetail>(`/suppliers/${supplierId}`),
        api<PaginatedResponse<MaintenanceItem>>(`/suppliers/${supplierId}/maintenances`),
        api<PaginatedResponse<TransactionItem>>(`/suppliers/${supplierId}/transactions`),
      ]);
      setSupplier(supRes);
      setMaintenances(maintRes.data);
      setTransactions(txRes.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return { supplier, maintenances, transactions, loading, reload: loadData };
}

async function deleteSupplier(id: string, redirect: () => void): Promise<void> {
  if (!confirm('Sei sicuro di voler eliminare questo fornitore?')) {
    return;
  }
  try {
    await api(`/suppliers/${id}`, { method: 'DELETE' });
    toast.success('Fornitore eliminato');
    redirect();
  } catch {}
}

function SupplierMeta({ supplier }: { supplier: SupplierDetail }): ReactElement {
  return (
    <div className="flex items-center gap-3 mb-6">
      <Badge variant="secondary">{labelFor(SUPPLIER_CATEGORY_LABELS, supplier.category)}</Badge>
      {supplier.ratingsCount > 0 && supplier.rating !== undefined ? (
        <div className="flex items-center gap-1 text-amber-500">
          <Star className="h-4 w-4 fill-current" />
          <span className="text-sm font-medium">{supplier.rating.toFixed(2)}</span>
          <span className="text-xs text-muted-foreground">({supplier.ratingsCount})</span>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">nessuna valutazione</span>
      )}
      <span className="text-sm text-muted-foreground">
        {supplier.jobsCompleted} {supplier.jobsCompleted === 1 ? 'intervento completato' : 'interventi completati'}
      </span>
    </div>
  );
}

export default function SupplierDetailPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const supplierId = params.id as string;
  const { supplier, maintenances, transactions, loading, reload } = useSupplierData(supplierId);
  const ctxPrefix = useContextBreadcrumbPrefix();

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Fornitore non trovato.</p>
      </div>
    );
  }

  const infoFields = [
    { label: 'Ragione Sociale', value: supplier.company },
    { label: 'Referente', value: supplier.contact },
    { label: 'Email', value: supplier.email },
    { label: 'Telefono', value: supplier.phone },
    { label: 'P.IVA', value: supplier.piva },
    { label: 'IBAN', value: supplier.iban, mono: true },
    { label: 'Indirizzo', value: supplier.address },
    { label: 'Categoria', value: labelFor(SUPPLIER_CATEGORY_LABELS, supplier.category) },
  ];

  return (
    <div>
      <PageHeader
        title={supplier.company}
        breadcrumbs={
          ctxPrefix
            ? [...ctxPrefix, { label: supplier.company }]
            : [{ label: 'Fornitori', href: '/studio/fornitori' }, { label: supplier.company }]
        }
        actions={
          <SupplierActions
            supplierId={supplierId}
            onDelete={(): void => {
              void deleteSupplier(supplierId, () => {
                router.push('/studio/fornitori');
              });
            }}
          />
        }
      />
      <SupplierMeta supplier={supplier} />
      <SupplierBuildingsSection
        supplierId={supplierId}
        buildings={supplier.buildings ?? []}
        onChanged={() => void reload()}
      />

      <Tabs defaultValue="anagrafica">
        <TabsList>
          <TabsTrigger value="anagrafica">Anagrafica</TabsTrigger>
          <TabsTrigger value="manutenzioni">Interventi</TabsTrigger>
          <TabsTrigger value="pagamenti">Pagamenti</TabsTrigger>
          <TabsTrigger value="valutazioni">Valutazioni</TabsTrigger>
        </TabsList>

        <TabsContent value="anagrafica">
          <SupplierInfoSection fields={infoFields} />
        </TabsContent>

        <TabsContent value="manutenzioni">
          <SupplierMaintenanceSection jobs={maintenances} />
        </TabsContent>

        <TabsContent value="pagamenti">
          <SupplierPaymentsSection invoices={transactions} />
        </TabsContent>

        <TabsContent value="valutazioni">
          <SupplierRatingsCard supplierId={supplierId} showItems showOwnVote />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SupplierActions({ supplierId, onDelete }: { supplierId: string; onDelete: () => void }): ReactElement {
  return (
    <>
      <div className="hidden sm:flex gap-2">
        <Link href={`/studio/fornitori/${supplierId}/modifica`}>
          <Button variant="outline" size="sm">
            <Pencil className="h-4 w-4 mr-2" />
            Modifica
          </Button>
        </Link>
        <Button variant="destructive" size="sm" onClick={onDelete}>
          <Trash2 className="h-4 w-4 mr-2" />
          Elimina
        </Button>
      </div>
      <div className="sm:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Azioni">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/studio/fornitori/${supplierId}/modifica`}>
                <Pencil className="h-4 w-4 mr-2" />
                Modifica
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Elimina
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
