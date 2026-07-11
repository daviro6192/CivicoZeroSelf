'use client';

import { useState, useEffect, useCallback, type ReactElement } from 'react';
import { Brain, Loader2 } from 'lucide-react';
import { StatCard } from '@/components/shared/stat-card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { api } from '@/lib/api-client';

import type { AdminAiUsageDto } from '@civicozero/shared/dto/admin';
import { UsageTable, OverrideDialog } from './_components';
import { AiConfigsPanel } from './_ai-configs';

const months = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

function formatMonth(year: number, monthIndex: number): string {
  return `${String(year)}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function useAiUsage(
  year: number,
  selectedMonth: number,
): {
  usage: AdminAiUsageDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [usage, setUsage] = useState<AdminAiUsageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await api<AdminAiUsageDto[]>(`/admin/ai-usage?month=${formatMonth(year, selectedMonth)}`);
      setUsage(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [year, selectedMonth]);
  useEffect(() => {
    void load();
  }, [load]);
  return { usage, loading, reload: load };
}

function UsageStats({ usage }: { usage: AdminAiUsageDto[] }): ReactElement {
  const totalOperations = usage.reduce((sum, r) => sum + r.operationsUsed, 0);
  const totalTokens = usage.reduce((sum, r) => sum + r.tokensConsumed, 0);
  const totalCostUsd = usage.reduce((sum, r) => sum + r.costUsd, 0);
  const activeAiStudios = usage.filter((r) => r.quota > 0).length;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard icon={Brain} label="Operazioni Totali" value={totalOperations} />
      <StatCard icon={Brain} label="Token Consumati" value={totalTokens.toLocaleString('it-IT')} />
      <StatCard
        icon={Brain}
        label="Costo Stimato (USD)"
        value={totalCostUsd < 0.01 ? `$${totalCostUsd.toFixed(4)}` : `$${totalCostUsd.toFixed(2)}`}
      />
      <StatCard icon={Brain} label="Studi con AI" value={activeAiStudios} />
    </div>
  );
}

function UsageTabContent(): ReactElement {
  const now = new Date();
  const [year] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const { usage, loading, reload } = useAiUsage(year, selectedMonth);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [selectedStudio, setSelectedStudio] = useState<string | null>(null);

  const handleOverride = (studioId: string): void => {
    setSelectedStudio(studioId);
    setOverrideOpen(true);
  };

  return (
    <>
      <UsageStats usage={usage} />
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <UsageTable
          data={usage.map((u) => ({
            studioId: u.studioId,
            studioName: u.studioName,
            operationsUsed: u.operationsUsed,
            quota: u.quota,
            tokensConsumed: u.tokensConsumed,
            costUsd: u.costUsd,
            plan: u.plan,
          }))}
          year={year}
          monthLabels={months}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onOverride={handleOverride}
        />
      )}
      <OverrideDialog
        open={overrideOpen}
        onOpenChange={setOverrideOpen}
        studioId={selectedStudio}
        onSaved={(): void => {
          void reload();
        }}
      />
    </>
  );
}

export default function AiSettingsPage(): ReactElement {
  return (
    <Tabs defaultValue="usage" className="space-y-6">
      <TabsList className="w-full sm:w-auto">
        <TabsTrigger value="usage" className="flex-1 sm:flex-initial">
          Uso
        </TabsTrigger>
        <TabsTrigger value="prompts" className="flex-1 sm:flex-initial">
          Prompt e Modelli
        </TabsTrigger>
      </TabsList>
      <TabsContent value="usage" className="space-y-8">
        <UsageTabContent />
      </TabsContent>
      <TabsContent value="prompts">
        <AiConfigsPanel />
      </TabsContent>
    </Tabs>
  );
}
