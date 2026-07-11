'use client';

import { type ReactElement } from 'react';
import { Check, X, Crown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';

function plural(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

function aiQuotaItem(label: string, enabled: boolean, quota: number): { name: string; ok: boolean } {
  if (enabled && quota > 0) {
    return { name: `${label} (${String(quota)}/mese)`, ok: true };
  }
  return { name: label, ok: false };
}

function buildFeatures(c: PlanResponseDto['config']): { name: string; ok: boolean }[] {
  return [
    {
      name: c.maxBuildings === 0 ? 'Immobili illimitati' : `Fino a ${plural(c.maxBuildings, 'immobile', 'immobili')}`,
      ok: true,
    },
    {
      name: c.maxStaff === 0 ? 'Staff illimitato' : plural(c.maxStaff, 'membro staff', 'membri staff'),
      ok: true,
    },
    {
      name: c.maxSessions === 1 ? '1 sessione simultanea' : `${String(c.maxSessions)} sessioni simultanee`,
      ok: true,
    },
    { name: `${String(c.maxStorageMb)} MB documenti`, ok: true },
    { name: 'Ticketing', ok: c.moduleTicketing },
    { name: 'Finanza completa', ok: c.moduleFinance },
    { name: 'Gestione morosità', ok: c.moduleDelinquency },
    { name: 'Assemblee con quorum', ok: c.moduleAssemblies },
    { name: 'Comunicazioni email', ok: c.moduleCommunications },
    { name: 'SMTP personalizzato', ok: c.moduleSmtpCustom },
    aiQuotaItem('AI - Analisi documenti', c.moduleAi, c.aiDocumentAnalysis),
    aiQuotaItem('AI - Parsing estratti conto', c.moduleAi, c.aiBankParsing),
    aiQuotaItem('AI - Riepilogo bilancio', c.moduleAi, c.aiBalanceSummary),
    aiQuotaItem('AI - Riepilogo preventivo', c.moduleAi, c.aiPreventivoSummary),
    aiQuotaItem('AI - Import massivo', c.moduleAi, c.aiBulkImport),
  ];
}

interface PlanCardsProps {
  plans: PlanResponseDto[];
  currentPlanId: string | null;
  recommendedPlanId?: string | null;
  busyPlanId?: string | null;
  onSelect: (planId: string) => void;
}

export function PlanCards({
  plans,
  currentPlanId,
  recommendedPlanId,
  busyPlanId,
  onSelect,
}: PlanCardsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          recommended={recommendedPlanId === plan.id}
          isCurrent={currentPlanId === plan.id}
          busy={busyPlanId === plan.id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

interface PlanCardProps {
  plan: PlanResponseDto;
  recommended: boolean;
  isCurrent: boolean;
  busy: boolean;
  onSelect: (planId: string) => void;
}

function PlanCard({ plan, recommended, isCurrent, busy, onSelect }: PlanCardProps): ReactElement {
  const features = buildFeatures(plan.config);
  const isFree = plan.price === 0;
  return (
    <div
      className={`rounded-2xl border bg-white p-8 flex flex-col ${recommended ? 'ring-2 ring-primary shadow-lg' : ''}`}
    >
      <PlanHeader plan={plan} recommended={recommended} isCurrent={isCurrent} />
      <PlanPrice price={plan.price} isFree={isFree} />
      <ul className="space-y-3 mb-8 flex-1">
        {features.map((f) => (
          <li key={f.name} className="flex items-center gap-3">
            {f.ok ? (
              <Check className="h-4 w-4 text-emerald-500 shrink-0" />
            ) : (
              <X className="h-4 w-4 text-gray-300 shrink-0" />
            )}
            <span className={`text-sm ${f.ok ? 'text-gray-700' : 'text-gray-400'}`}>{f.name}</span>
          </li>
        ))}
      </ul>
      <PlanCardCta plan={plan} recommended={recommended} isCurrent={isCurrent} busy={busy} onSelect={onSelect} />
    </div>
  );
}

function PlanHeader({
  plan,
  recommended,
  isCurrent,
}: {
  plan: PlanResponseDto;
  recommended: boolean;
  isCurrent: boolean;
}): ReactElement {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
        {isCurrent && <Badge variant="secondary">Attivo</Badge>}
        {recommended && !isCurrent && (
          <Badge className="bg-primary text-white">
            <Crown className="h-3 w-3 mr-1" />
            Consigliato
          </Badge>
        )}
      </div>
    </div>
  );
}

function PlanPrice({ price, isFree }: { price: number; isFree: boolean }): ReactElement {
  return (
    <div className="mb-8">
      <span className="text-5xl font-extrabold text-gray-900">
        {isFree ? 'Gratis' : `€${price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`}
      </span>
      {!isFree && <span className="text-gray-500 ml-1">/ mese</span>}
    </div>
  );
}

function ctaLabel(isCurrent: boolean, isFree: boolean, planName: string): string {
  if (isCurrent) {
    return 'Piano attivo';
  }
  if (isFree) {
    return 'Piano gratuito';
  }
  return `Passa a ${planName}`;
}

function PlanCardCta({ plan, recommended, isCurrent, busy, onSelect }: PlanCardProps): ReactElement {
  const isFree = plan.price === 0;
  return (
    <Button
      size="lg"
      variant={recommended && !isCurrent ? 'default' : 'outline'}
      className="w-full"
      disabled={isCurrent || busy || isFree}
      onClick={() => {
        onSelect(plan.id);
      }}
    >
      {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
      {!busy && recommended && !isCurrent && <Crown className="h-4 w-4 mr-2" />}
      {ctaLabel(isCurrent, isFree, plan.name)}
    </Button>
  );
}
