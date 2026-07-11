'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DangerZone } from './_components/danger-zone';
import { PageHeader } from '@/components/shared/page-header';
import { cn } from '@/lib/utils';
import { api, apiDownload } from '@/lib/api-client';
import { useStudioPlan, type PlanModule } from '@/hooks/use-studio-plan';
import { OverviewTab, type BuildingData } from './_components/building-tabs';
import { CondominiSection, UnitaSection } from './_components/tab-sections';
import {
  useBuildingRelatedData,
  type TicketStat,
  type MaintenanceStat,
  type DelinquencyStat,
} from './_hooks/use-building-related';
import { TicketTab, ManutenzioniTab, AssembleeTab, DocTab } from './_components/building-list-tabs';
import { BuildingHeaderActions, usePendingAccessCount } from './_components/header-actions';
import { FinanzeTab } from './_components/building-finanze-tab';
import { FornitoriTab } from './_components/building-fornitori-tab';
import { RasTab } from './_components/ras-tab';

import { type UnitsListResponse, type CondominoItem, type PaginatedResponse, fmt } from './types';

interface TabDef {
  id: string;
  label: string;
  module?: PlanModule;
}

const tabConfig: TabDef[] = [
  { id: 'panoramica', label: 'Panoramica' },
  { id: 'condomini', label: 'Condomini' },
  { id: 'unita', label: 'Unità' },
  { id: 'finanze', label: 'Finanze', module: 'moduleFinance' },
  { id: 'fornitori', label: 'Fornitori' },
  { id: 'ticket', label: 'Ticket', module: 'moduleTicketing' },
  { id: 'manutenzioni', label: 'Interventi' },
  { id: 'assemblee', label: 'Assemblee', module: 'moduleAssemblies' },
  { id: 'documenti', label: 'Documenti' },
  { id: 'ras', label: 'RAS' },
];

const TAB_ALIASES: Record<string, string> = {
  interventi: 'manutenzioni',
};

function resolveTabAlias(tab: string): string {
  return TAB_ALIASES[tab] ?? tab;
}

interface BuildingDetailData {
  building: BuildingData | null;
  unitsData: UnitsListResponse | null;
  condominiData: CondominoItem[];
  loading: boolean;
  reload: () => void;
}

function useBuildingDetail(id: string): BuildingDetailData {
  const router = useRouter();
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [unitsData, setUnitsData] = useState<UnitsListResponse | null>(null);
  const [condominiData, setCondominiData] = useState<CondominoItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const bRes = await api<BuildingData>(`/buildings/${id}`);
      setBuilding(bRes);
      const [uRes, cRes] = await Promise.allSettled([
        api<UnitsListResponse>(`/units?buildingId=${id}&limit=100`),
        api<PaginatedResponse<CondominoItem>>(`/condomini?buildingId=${id}&limit=100`),
      ]);
      if (uRes.status === 'fulfilled') {
        setUnitsData(uRes.value);
      }
      if (cRes.status === 'fulfilled') {
        setCondominiData(cRes.value.data);
      }
      void api(`/buildings/${id}/view`, { method: 'POST' }).catch(() => {});
    } catch {
      toast.error('Immobile non trovato');
      router.replace('/studio/immobili');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    building,
    unitsData,
    condominiData,
    loading,
    reload: (): void => {
      void load();
    },
  };
}

function BuildingSummaryCard(p: { building: BuildingData; unitCount: number; condCount: number }): ReactElement {
  const { building, unitCount, condCount } = p;
  return (
    <Card className="mb-5">
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{building.name}</h2>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <MapPin className="h-3.5 w-3.5" />
              {building.address}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {building.delinquencyTotal > 0 && (
              <Badge variant="destructive">Morosità {fmt(building.delinquencyTotal)}</Badge>
            )}
            <Badge variant="secondary">{unitCount} unità</Badge>
            <Badge variant="outline">{condCount} condomini</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// confirmation is handled by the DangerZone AlertDialog; no extra native confirm here
async function deleteBuilding(id: string, redirect: () => void): Promise<void> {
  try {
    await api(`/buildings/${id}`, { method: 'DELETE' });
    toast.success('Immobile archiviato');
    redirect();
  } catch {}
}

export default function BuildingDetailPage(): ReactElement | null {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const rawTab = resolveTabAlias(searchParams.get('tab') ?? '');
  const initialTab = tabConfig.some((t) => t.id === rawTab) ? rawTab : 'panoramica';
  const [tab, setTab] = useState(initialTab);

  const handleTabChange = (t: string): void => {
    const y = window.scrollY;
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url.toString());
    requestAnimationFrame(() => {
      window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior });
    });
  };
  const { building, unitsData, condominiData, loading, reload } = useBuildingDetail(id);
  const pendingAccessCount = usePendingAccessCount(id);

  const nav = (p: string): void => {
    router.push(p);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!building) {
    return null;
  }

  const bUnits = unitsData?.data ?? [];
  const bCond = condominiData;

  return (
    <div>
      <PageHeader
        title={building.name}
        breadcrumbs={[{ label: 'Immobili', href: '/studio/immobili' }, { label: building.name }]}
        actions={<BuildingHeaderActions id={id} pendingCount={pendingAccessCount} />}
      />
      <BuildingSummaryCard building={building} unitCount={bUnits.length} condCount={bCond.length} />
      <TabBar tab={tab} setTab={handleTabChange} />

      <TabContent
        tab={tab}
        building={building}
        buildingId={id}
        bUnits={bUnits}
        bCond={bCond}
        unitsData={unitsData}
        onNavigate={nav}
        onTabChange={handleTabChange}
        onImported={reload}
      />

      <DangerZone
        onDelete={() => {
          void deleteBuilding(id, () => {
            router.push('/studio/immobili');
          });
        }}
      />
    </div>
  );
}

interface TabContentProps {
  tab: string;
  building: BuildingData;
  buildingId: string;
  bUnits: { id: string; floor: number; number: string; type: string; sqm: number; millesimi: number }[];
  bCond: { id: string; firstName: string; lastName: string }[];
  unitsData: UnitsListResponse | null;
  onNavigate: (path: string) => void;
  onTabChange: (tab: string) => void;
  onImported: () => void;
}

function TabContent(p: TabContentProps): ReactElement | null {
  const { bDel, openTk, actMa } = useBuildingRelatedData(p.buildingId);
  const tabs = buildTabs({ p, bDel, openTk, actMa });
  const render = tabs[p.tab];
  return render ? render() : null;
}

interface BuildTabsArgs {
  p: TabContentProps;
  bDel: DelinquencyStat[];
  openTk: TicketStat[];
  actMa: MaintenanceStat[];
}

function buildTabs(args: BuildTabsArgs): Record<string, () => ReactElement> {
  const { p, bDel, openTk, actMa } = args;
  return {
    panoramica: () => (
      <OverviewTab
        building={p.building}
        bUnits={p.bUnits}
        bCond={p.bCond}
        openTk={openTk}
        actMa={actMa}
        onNavigate={p.onNavigate}
        onTabChange={p.onTabChange}
      />
    ),
    condomini: () => <CondominiSection buildingId={p.buildingId} bDel={bDel} onNavigate={p.onNavigate} />,
    unita: () => (
      <UnitaSection
        buildingId={p.buildingId}
        unitsData={p.unitsData}
        onNavigate={p.onNavigate}
        onImported={p.onImported}
      />
    ),
    finanze: () => <FinanzeTab building={p.building} />,
    fornitori: () => <FornitoriTab buildingId={p.buildingId} onNavigate={p.onNavigate} />,
    ticket: () => <TicketTab buildingId={p.buildingId} onNavigate={p.onNavigate} />,
    manutenzioni: () => <ManutenzioniTab buildingId={p.buildingId} onNavigate={p.onNavigate} />,
    assemblee: () => <AssembleeTab buildingId={p.buildingId} onNavigate={p.onNavigate} />,
    documenti: () => (
      <DocTab
        buildingId={p.buildingId}
        onNavigate={p.onNavigate}
        onDownload={(docId, name) => {
          void apiDownload(`/documents/${docId}/download`, name).catch(() => {});
        }}
      />
    ),
    ras: () => (
      <RasTab
        buildingId={p.buildingId}
        onNavigate={p.onNavigate}
        onDownload={(docId, name) => {
          void apiDownload(`/documents/${docId}/download`, name).catch(() => {});
        }}
      />
    ),
  };
}

function TabBar({ tab, setTab }: { tab: string; setTab: (t: string) => void }): ReactElement {
  const router = useRouter();
  const { hasModule } = useStudioPlan();
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 mb-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] sm:[mask-image:none]">
      {tabConfig.map((t) => {
        const locked = t.module !== undefined && !hasModule(t.module);
        const isActive = tab === t.id && !locked;
        return (
          <button
            key={t.id}
            onClick={() => {
              if (locked) {
                router.push('/studio/upgrade');
                return;
              }
              setTab(t.id);
            }}
            className={cn(
              'px-3.5 py-1.5 text-sm font-medium rounded-full whitespace-nowrap transition-all flex-shrink-0 inline-flex items-center gap-1.5',
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground border hover:bg-muted',
              locked && 'opacity-60',
            )}
          >
            {t.label}
            {locked && <Lock className="h-3 w-3" />}
          </button>
        );
      })}
    </div>
  );
}
