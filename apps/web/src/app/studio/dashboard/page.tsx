'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Truck, Wrench, Calendar, FileUp, UserPlus, X } from 'lucide-react';
import { ChecklistCard, type ChecklistStep } from '@/components/shared/checklist-card';
import { api } from '@/lib/api-client';

import type { StudioDashboardDto } from '@civicozero/shared/dto/dashboard';
import type { AgendaItemResponseDto } from '@civicozero/shared/dto/agenda';
import type { OnboardingStateDto } from '@civicozero/shared/dto/onboarding';
import {
  AgendaSection,
  QuickActionsCard,
  RecentTicketsCard,
  UpcomingAssembliesCard,
  BuildingsStatCard,
  CondominiStatCard,
  OpenTicketsStatCard,
  DelinquencyStatCard,
} from './_components';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface FilterOption {
  id: string;
  label: string;
}

interface DashboardState {
  dashboard: StudioDashboardDto | null;
  agenda: AgendaItemResponseDto[];
  onboarding: OnboardingStateDto | null;
  buildingOptions: FilterOption[];
  condominoOptions: FilterOption[];
  loading: boolean;
}

interface UseDashboardResult extends DashboardState {
  dismissChecklist: () => void;
}

interface BuildingItem {
  id: string;
  name: string;
}

interface CondominoItem {
  id: string;
  firstName: string;
  lastName: string;
}

function useDashboardData(): UseDashboardResult {
  const [state, setState] = useState<DashboardState>({
    dashboard: null,
    agenda: [],
    onboarding: null,
    buildingOptions: [],
    condominoOptions: [],
    loading: true,
  });

  const load = useCallback(async () => {
    try {
      const [dashboard, agRes, onboarding, buildingsRes, condominiRes] = await Promise.all([
        api<StudioDashboardDto>('/dashboard'),
        api<PaginatedResponse<AgendaItemResponseDto>>('/agenda?limit=5'),
        api<OnboardingStateDto>('/onboarding/state'),
        api<PaginatedResponse<BuildingItem>>('/buildings?limit=100').catch(() => ({ data: [], meta: { total: 0 } })),
        api<PaginatedResponse<CondominoItem>>('/condomini?limit=200').catch(() => ({ data: [], meta: { total: 0 } })),
      ]);
      setState({
        dashboard,
        agenda: agRes.data,
        onboarding,
        buildingOptions: buildingsRes.data.map((b) => ({ id: b.id, label: b.name })),
        condominoOptions: condominiRes.data.map((c) => ({
          id: c.id,
          label: `${c.firstName} ${c.lastName}`.trim(),
        })),
        loading: false,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dismissChecklist = useCallback((): void => {
    void api('/onboarding/checklist-dismissed', { method: 'PATCH' })
      .then(() => {
        setState((prev) => ({
          ...prev,
          onboarding: prev.onboarding ? Object.assign({}, prev.onboarding, { checklistDismissed: true }) : null,
        }));
      })
      .catch(() => {});
  }, []);

  return {
    dashboard: state.dashboard,
    agenda: state.agenda,
    onboarding: state.onboarding,
    buildingOptions: state.buildingOptions,
    condominoOptions: state.condominoOptions,
    loading: state.loading,
    dismissChecklist,
  };
}

const quickActions = [
  { label: 'Immobili', icon: Building2, to: '/studio/immobili/nuovo', color: 'bg-violet-500' },
  { label: 'Condomini', icon: UserPlus, to: '/studio/condomini/nuovo', color: 'bg-primary' },
  { label: 'Fornitori', icon: Truck, to: '/studio/fornitori/nuovo', color: 'bg-slate-500' },
  { label: 'Interventi', icon: Wrench, to: '/studio/interventi/nuovo', color: 'bg-amber-500' },
  { label: 'Assemblee', icon: Calendar, to: '/studio/assemblee/nuova', color: 'bg-emerald-500' },
  { label: 'Documenti', icon: FileUp, to: '/studio/documenti/upload', color: 'bg-blue-500' },
];

interface ChecklistStepDef {
  id: string;
  label: string;
  href: string;
  key: keyof OnboardingStateDto;
}

const CHECKLIST_STEPS: ChecklistStepDef[] = [
  { id: 'building', label: 'Crea il primo immobile', href: '/studio/immobili/nuovo', key: 'hasBuilding' },
  { id: 'unit', label: 'Aggiungi unità', href: '/studio/immobili', key: 'hasUnit' },
  { id: 'condomino', label: 'Invita un condomino', href: '/studio/condomini/nuovo', key: 'hasCondomino' },
  {
    id: 'templates',
    label: 'Configura i template email',
    href: '/studio/impostazioni-studio?tab=template',
    key: 'hasConfiguredTemplates',
  },
  { id: 'document', label: 'Carica un documento', href: '/studio/documenti/upload', key: 'hasDocument' },
  { id: 'finance', label: 'Esplora le finanze', href: '/studio/finanze', key: 'hasExploredFinance' },
  { id: 'invite', label: 'Invita un condomino attivo', href: '/studio/condomini', key: 'hasInvitedCondomino' },
];

function buildChecklistSteps(onboarding: OnboardingStateDto): ChecklistStep[] {
  return CHECKLIST_STEPS.map((s) => ({
    id: s.id,
    label: s.label,
    completed: Boolean(onboarding[s.key]),
  }));
}

function OnboardingChecklist({
  onboarding,
  onDismiss,
}: {
  onboarding: OnboardingStateDto;
  onDismiss: () => void;
}): ReactElement {
  const router = useRouter();
  const steps = buildChecklistSteps(onboarding);

  function handleStepClick(stepId: string): void {
    const def = CHECKLIST_STEPS.find((s) => s.id === stepId);
    if (def) {
      router.push(def.href);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onDismiss}
        className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-600 transition-colors"
        aria-label="Chiudi checklist"
      >
        <X className="h-4 w-4" />
      </button>
      <ChecklistCard title="Inizia con CivicoZero" steps={steps} onStepToggle={handleStepClick} className="pr-10" />
    </div>
  );
}

function StatsRow({
  d,
  loading,
  buildingOptions,
  condominoOptions,
}: {
  d: StudioDashboardDto | null;
  loading: boolean;
  buildingOptions: FilterOption[];
  condominoOptions: FilterOption[];
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 auto-rows-fr">
      <BuildingsStatCard count={d?.buildingsCount} options={buildingOptions} loading={loading} />
      <CondominiStatCard count={d?.condominiCount} condominoOptions={condominoOptions} loading={loading} />
      <OpenTicketsStatCard
        count={d?.openTickets}
        delta={d?.openTicketsDeltaYesterday}
        recentTitles={d?.recentTicketTitles ?? []}
        loading={loading}
      />
      <DelinquencyStatCard total={d?.totalDelinquency} trend={d?.delinquencyTrend ?? []} loading={loading} />
    </div>
  );
}

export default function DashboardPage(): ReactElement {
  const router = useRouter();
  const { dashboard, agenda, onboarding, buildingOptions, condominoOptions, loading, dismissChecklist } =
    useDashboardData();
  const navigate = (path: string): void => {
    router.push(path);
  };
  const showChecklist = onboarding !== null && !onboarding.checklistDismissed;

  return (
    <div className="space-y-8" data-tour="dashboard">
      {showChecklist && <OnboardingChecklist onboarding={onboarding} onDismiss={dismissChecklist} />}
      <StatsRow d={dashboard} loading={loading} buildingOptions={buildingOptions} condominoOptions={condominoOptions} />
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <AgendaSection items={agenda} />
        <QuickActionsCard actions={quickActions} />
      </div>
      <RecentTicketsCard tickets={(dashboard?.recentTickets ?? []) as never[]} onNavigate={navigate} />
      <UpcomingAssembliesCard assemblies={(dashboard?.upcomingAssemblies ?? []) as never[]} onNavigate={navigate} />
    </div>
  );
}
