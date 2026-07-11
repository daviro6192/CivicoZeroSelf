'use client';

import { useEffect, useState, useCallback } from 'react';
import type { StudioPlanFeaturesDto } from '@civicozero/shared/dto/studio';
import type { PlanModule } from '@civicozero/shared';
import { api, ApiClientError } from '@/lib/api-client';

export type { PlanModule };

export type PlanLimit = 'maxBuildings' | 'maxSessions' | 'maxStaff' | 'maxStorageMb';

export type PlanQuota =
  | 'aiDocumentAnalysis'
  | 'aiBankParsing'
  | 'aiBalanceSummary'
  | 'aiPreventivoSummary'
  | 'aiBulkImport';

interface UseStudioPlanResult {
  plan: StudioPlanFeaturesDto | null;
  loading: boolean;
  hasModule: (mod: PlanModule) => boolean;
  getLimit: (key: PlanLimit) => number;
  getQuota: (key: PlanQuota) => number;
  reload: () => Promise<void>;
}

let cachedPlan: StudioPlanFeaturesDto | null = null;
let inflight: Promise<StudioPlanFeaturesDto> | null = null;

function fetchPlanFeatures(): Promise<StudioPlanFeaturesDto> {
  if (cachedPlan) {
    return Promise.resolve(cachedPlan);
  }
  if (!inflight) {
    inflight = api<StudioPlanFeaturesDto>('/studio/plan-features')
      .then((res) => {
        cachedPlan = res;
        return res;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function invalidateStudioPlan(): void {
  cachedPlan = null;
}

export function useStudioPlan(): UseStudioPlanResult {
  const [plan, setPlan] = useState(cachedPlan);
  const [loading, setLoading] = useState(cachedPlan === null);

  const reload = useCallback(async (): Promise<void> => {
    invalidateStudioPlan();
    setLoading(true);
    try {
      const fresh = await fetchPlanFeatures();
      setPlan(fresh);
    } catch (err) {
      if (!(err instanceof ApiClientError) || err.statusCode !== 401) {
        // 401 means user is not authenticated; PlanGate falls back to no-modules
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (cachedPlan) {
      setPlan(cachedPlan);
      setLoading(false);
      return;
    }
    let active = true;
    fetchPlanFeatures()
      .then((fresh) => {
        if (active) {
          setPlan(fresh);
        }
      })
      .catch(() => {
        // ignore — gating defaults to locked when plan unknown
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return (): void => {
      active = false;
    };
  }, []);

  function hasModule(mod: PlanModule): boolean {
    return Boolean(plan?.config[mod]);
  }
  function getLimit(key: PlanLimit): number {
    return plan?.config[key] ?? 0;
  }
  function getQuota(key: PlanQuota): number {
    return plan?.config[key] ?? 0;
  }

  return { plan, loading, hasModule, getLimit, getQuota, reload };
}
