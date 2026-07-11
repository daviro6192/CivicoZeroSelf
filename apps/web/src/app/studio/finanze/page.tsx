'use client';

import { type ReactElement, Suspense, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useUrlSync, isValidTab, type TabId } from './_hooks/use-url-sync';
import { Wallet, AlertTriangle, Receipt, Loader2, Shield, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { api } from '@/lib/api-client';

import { FinanceTabs } from './_components/finance-tabs';
import { PlanGate } from '@/components/shared/plan-gate';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(a);
}

interface BuildingOption {
  id: string;
  name: string;
  balance: number;
  delinquencyTotal: number;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface CashBalance {
  buildingId: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  pendingRatesAmount: number;
}

interface ReserveFund {
  balance: number;
  reserveFundMinimum: number;
  reserveFundActual: number;
  isCompliant: boolean;
}

function useFinanceData(selectedBuilding: string): {
  buildings: BuildingOption[];
  balance: CashBalance | null;
  reserveFund: ReserveFund | null;
  loading: boolean;
} {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [balance, setBalance] = useState<CashBalance | null>(null);
  const [reserveFund, setReserveFund] = useState<ReserveFund | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBuildings = useCallback(async () => {
    try {
      const res = await api<PaginatedResponse<BuildingOption>>('/buildings?limit=100');
      setBuildings(res.data);
    } catch {}
  }, []);

  const loadFinanceData = useCallback(async () => {
    if (!selectedBuilding) {
      return;
    }
    setLoading(true);
    try {
      const [balRes, rfRes] = await Promise.all([
        api<CashBalance>(`/transactions/balance?buildingId=${selectedBuilding}`),
        api<ReserveFund>(`/transactions/reserve-fund?buildingId=${selectedBuilding}`).catch(() => null),
      ]);
      setBalance(balRes);
      setReserveFund(rfRes);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [selectedBuilding]);

  useEffect(() => {
    void loadBuildings();
  }, [loadBuildings]);

  useEffect(() => {
    void loadFinanceData();
  }, [loadFinanceData]);

  return { buildings, balance, reserveFund, loading };
}

function pickInitialBuilding(buildings: BuildingOption[], selected: string, urlId: string): string | null {
  if (buildings.length === 0 || selected) {
    return null;
  }
  if (urlId && buildings.find((b) => b.id === urlId)) {
    return urlId;
  }
  if (!urlId) {
    return buildings[0]?.id ?? '';
  }
  return null;
}

interface FinancePageBodyProps {
  urlBuildingMissing: boolean;
  selectedBuilding: string;
  loading: boolean;
  balance: CashBalance | null;
  building: BuildingOption | undefined;
  reserveFund: ReserveFund | null;
  activeTab: string;
  setActiveTab: (t: string) => void;
  router: ReturnType<typeof useRouter>;
}

function FinanceStatsRow({
  balance,
  building,
  reserveFund,
}: {
  balance: CashBalance | null;
  building: BuildingOption | undefined;
  reserveFund: ReserveFund | null;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <StatCard icon={Wallet} label="Saldo Cassa" value={fmt(balance?.balance ?? 0)} />
      <StatCard icon={AlertTriangle} label="Morosità Totale" value={fmt(building?.delinquencyTotal ?? 0)} />
      <StatCard icon={Receipt} label="Rate da Incassare" value={fmt(balance?.pendingRatesAmount ?? 0)} />
      <StatCard icon={Shield} label="Fondo Riserva" value={fmt(reserveFund?.reserveFundActual ?? 0)} />
    </div>
  );
}

function FinancePageBody(p: FinancePageBodyProps): ReactElement {
  if (p.urlBuildingMissing && !p.selectedBuilding) {
    return <MissingBuildingEmpty router={p.router} />;
  }
  if (p.loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <>
      <FinanceStatsRow balance={p.balance} building={p.building} reserveFund={p.reserveFund} />
      <FinanceTabs selectedBuilding={p.selectedBuilding} activeTab={p.activeTab} setActiveTab={p.setActiveTab} />
    </>
  );
}

function MissingBuildingEmpty({ router }: { router: ReturnType<typeof useRouter> }): ReactElement {
  return (
    <div className="py-16 text-center space-y-4">
      <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
      <p className="text-lg font-medium">Immobile non trovato</p>
      <p className="text-sm text-muted-foreground">L immobile richiesto non esiste piu o non e accessibile.</p>
      <div className="flex justify-center gap-3">
        <Button
          variant="outline"
          onClick={() => {
            router.push('/studio/finanze');
          }}
        >
          Seleziona immobile
        </Button>
        <Link href="/studio/immobili">
          <Button>Vai alla lista immobili</Button>
        </Link>
      </div>
    </div>
  );
}

export default function FinancePage(): ReactElement {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <FinancePageInner />
    </Suspense>
  );
}

function FinancePageInner(): ReactElement {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlBuildingId = searchParams.get('buildingId') ?? '';
  const urlTab = searchParams.get('tab') ?? '';
  const [selectedBuilding, setSelectedBuilding] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>(isValidTab(urlTab) ? urlTab : 'movimenti');
  const { buildings, balance, reserveFund, loading } = useFinanceData(selectedBuilding);
  const building = buildings.find((b) => b.id === selectedBuilding);
  const urlBuildingMissing =
    urlBuildingId !== '' && buildings.length > 0 && !buildings.find((b) => b.id === urlBuildingId);

  useEffect(() => {
    const next = pickInitialBuilding(buildings, selectedBuilding, urlBuildingId);
    if (next !== null) {
      setSelectedBuilding(next);
    }
  }, [buildings, selectedBuilding, urlBuildingId]);

  useUrlSync(selectedBuilding, activeTab, urlBuildingId, urlTab);

  const onTabChange = (t: string): void => {
    if (isValidTab(t)) {
      setActiveTab(t);
    }
  };

  return (
    <PlanGate feature="la gestione finanziaria" module="moduleFinance">
      <div>
        <PageHeader
          title="Finanze"
          description="Panoramica finanziaria dei tuoi condomini"
          actions={
            <Link href="/studio/finanze/nuova-transazione">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                <span>Nuova transazione</span>
              </Button>
            </Link>
          }
        />
        <div className="mb-8 max-w-xs">
          <ComboSelect
            label="Condominio"
            value={selectedBuilding}
            onChange={setSelectedBuilding}
            options={buildings.map((b) => ({ value: b.id, label: b.name }))}
            searchable
            placeholder="Seleziona immobile"
          />
        </div>
        <FinancePageBody
          urlBuildingMissing={urlBuildingMissing}
          selectedBuilding={selectedBuilding}
          loading={loading}
          balance={balance}
          building={building}
          reserveFund={reserveFund}
          activeTab={activeTab}
          setActiveTab={onTabChange}
          router={router}
        />
      </div>
    </PlanGate>
  );
}
