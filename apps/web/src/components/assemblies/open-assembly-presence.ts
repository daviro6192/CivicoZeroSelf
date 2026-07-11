'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';

export interface Participant {
  id: string;
  condominoId: string;
  condominoName: string;
  millesimi: number;
  present: boolean;
  delegation?: string;
  rsvpStatus: string;
}

export interface QuorumStatus {
  reached: boolean;
  pct: number;
  required: number;
}

export function quorumFor(
  estimated: { heads: number; millesimi: number },
  totals: { heads: number; millesimi: number },
  call: 'first' | 'second',
): QuorumStatus {
  const requiredMillesimi = call === 'first' ? Math.ceil((totals.millesimi * 2) / 3) : Math.ceil(totals.millesimi / 3);
  const requiredHeads = call === 'first' ? Math.floor(totals.heads / 2) + 1 : Math.ceil(totals.heads / 3);
  const reached = estimated.millesimi >= requiredMillesimi && estimated.heads >= requiredHeads;
  const pct = requiredMillesimi === 0 ? 0 : Math.min(100, Math.round((estimated.millesimi / requiredMillesimi) * 100));
  return { reached, pct, required: requiredMillesimi };
}

export function computeEstimated(
  participants: Participant[],
  selected: Set<string>,
  delegations: Record<string, string>,
): { heads: number; millesimi: number } {
  const presentCondomini = new Set(participants.filter((p) => selected.has(p.id)).map((p) => p.condominoId));
  let heads = 0;
  let millesimi = 0;
  for (const p of participants) {
    const delegate = delegations[p.id];
    if (selected.has(p.id) || (delegate && presentCondomini.has(delegate))) {
      heads += 1;
      millesimi += p.millesimi;
    }
  }
  return { heads, millesimi };
}

export async function applyPresenceDeltas(
  assemblyId: string,
  participants: Participant[],
  selected: Set<string>,
  delegations: Record<string, string>,
): Promise<void> {
  for (const p of participants) {
    const desiredPresent = selected.has(p.id);
    const desiredDelegate = delegations[p.id] ?? null;
    const body: { present?: boolean; delegateTo?: string | null } = {};
    if (desiredPresent !== p.present) {
      body.present = desiredPresent;
    }
    if (desiredDelegate !== (p.delegation ?? null)) {
      body.delegateTo = desiredDelegate;
    }
    if (Object.keys(body).length === 0) {
      continue;
    }
    await api(`/assemblies/${assemblyId}/participants/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }
}

export interface PresenceState {
  selected: Set<string>;
  delegations: Record<string, string>;
  toggle: (id: string) => void;
  setDelegation: (id: string, condominoId: string | null) => void;
}

export function usePresenceSelection(open: boolean, participants: Participant[]): PresenceState {
  const [selected, setSelected] = useState(new Set<string>());
  const [delegations, setDelegations] = useState<Record<string, string>>({});
  useEffect(() => {
    if (open) {
      setSelected(new Set(participants.filter((p) => p.rsvpStatus === 'confirmed' || p.present).map((p) => p.id)));
      setDelegations(
        Object.fromEntries(participants.filter((p) => p.delegation).map((p) => [p.id, p.delegation ?? ''])),
      );
    }
  }, [open, participants]);
  const toggle = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };
  const setDelegation = (id: string, condominoId: string | null): void => {
    setDelegations((prev) => {
      if (!condominoId) {
        return Object.fromEntries(Object.entries(prev).filter(([k]) => k !== id));
      }
      return { ...prev, [id]: condominoId };
    });
  };
  return { selected, delegations, toggle, setDelegation };
}

export interface PresidencyState {
  president: string | null;
  secretary: string | null;
  setPresident: (id: string | null) => void;
  setSecretary: (id: string | null) => void;
}

export function usePresidency(open: boolean, initialPresident?: string, initialSecretary?: string): PresidencyState {
  const [president, setPresident] = useState<string | null>(null);
  const [secretary, setSecretary] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setPresident(initialPresident ?? null);
      setSecretary(initialSecretary ?? null);
    }
  }, [open, initialPresident, initialSecretary]);
  return { president, secretary, setPresident, setSecretary };
}

export async function applyPresidency(
  assemblyId: string,
  current: { president: string | null; secretary: string | null },
  initial: { president: string | null; secretary: string | null },
): Promise<void> {
  const payload: { presidentId?: string | null; secretaryId?: string | null } = {};
  if (current.president !== initial.president) {
    payload.presidentId = current.president;
  }
  if (current.secretary !== initial.secretary) {
    payload.secretaryId = current.secretary;
  }
  if (Object.keys(payload).length === 0) {
    return;
  }
  await api(`/assemblies/${assemblyId}/presidency`, { method: 'PATCH', body: JSON.stringify(payload) });
}
