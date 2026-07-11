'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Plus, Loader2, RefreshCw, BarChart, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { api } from '@/lib/api-client';
import type { AdminCouponDto } from '@civicozero/shared/dto/admin';
import type { PlanResponseDto } from '@civicozero/shared/dto/plans';
import { fmtDate, fmtDiscount, fmtDuration, fmtUsage } from './_coupon-utils';
import { CreateCouponDialog } from './_coupon-create-dialog';
import { RedemptionsDialog } from './_coupon-redemptions-dialog';

function buildColumns(
  onStats: (c: AdminCouponDto) => void,
  onDisable: (c: AdminCouponDto) => void,
): DataListColumn<AdminCouponDto>[] {
  return [
    { header: 'Codice', cell: (c) => <span className="font-mono font-semibold">{c.code}</span> },
    { header: 'Sconto', cell: (c) => <span className="font-medium tabular-nums">{fmtDiscount(c)}</span> },
    { header: 'Durata', cell: (c) => <span className="text-sm">{fmtDuration(c)}</span> },
    {
      header: 'Stato',
      cell: (c) => <Badge variant={c.active ? 'success' : 'secondary'}>{c.active ? 'Attivo' : 'Disattivo'}</Badge>,
    },
    { header: 'Usi', cell: (c) => <span className="text-sm tabular-nums">{fmtUsage(c)}</span> },
    {
      header: 'Scadenza',
      cell: (c) => <span className="text-sm text-muted-foreground">{fmtDate(c.expiresAt)}</span>,
    },
    {
      header: 'Azioni',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (c) => <RowActions coupon={c} onStats={onStats} onDisable={onDisable} />,
    },
  ];
}

function RowActions({
  coupon,
  onStats,
  onDisable,
}: {
  coupon: AdminCouponDto;
  onStats: (c: AdminCouponDto) => void;
  onDisable: (c: AdminCouponDto) => void;
}): ReactElement {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => {
          onStats(coupon);
        }}
        title="Statistiche"
        aria-label="Statistiche"
      >
        <BarChart className="h-4 w-4" />
      </Button>
      {coupon.active && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={() => {
            onDisable(coupon);
          }}
          title="Disattiva"
          aria-label="Disattiva"
        >
          <Ban className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function MobileRow({
  coupon,
  onStats,
  onDisable,
}: {
  coupon: AdminCouponDto;
  onStats: (c: AdminCouponDto) => void;
  onDisable: (c: AdminCouponDto) => void;
}): ReactElement {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono font-semibold truncate min-w-0">{coupon.code}</span>
        <Badge variant={coupon.active ? 'success' : 'secondary'} className="shrink-0">
          {coupon.active ? 'Attivo' : 'Disattivo'}
        </Badge>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{fmtDiscount(coupon)}</span>
        <span className="text-muted-foreground">{fmtDuration(coupon)}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Usi: {fmtUsage(coupon)}</span>
        <RowActions coupon={coupon} onStats={onStats} onDisable={onDisable} />
      </div>
    </div>
  );
}

function HeaderControls({
  activeOnly,
  onActiveToggle,
  onReload,
  createOpen,
  setCreateOpen,
  plans,
  onCreated,
}: {
  activeOnly: boolean;
  onActiveToggle: (v: boolean) => void;
  onReload: () => void;
  createOpen: boolean;
  setCreateOpen: (v: boolean) => void;
  plans: PlanResponseDto[];
  onCreated: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <Switch checked={activeOnly} onCheckedChange={onActiveToggle} id="active-only" />
        <Label htmlFor="active-only" className="text-sm font-normal text-muted-foreground">
          Solo attivi
        </Label>
      </div>
      <Button variant="ghost" size="sm" onClick={onReload} title="Aggiorna" aria-label="Aggiorna">
        <RefreshCw className="h-4 w-4" />
      </Button>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogTrigger asChild>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-1" /> Nuovo codice
          </Button>
        </DialogTrigger>
        <CreateCouponDialog plans={plans} onCreated={onCreated} />
      </Dialog>
    </div>
  );
}

function CouponsBody({
  loading,
  coupons,
  onStats,
  onDisable,
}: {
  loading: boolean;
  coupons: AdminCouponDto[];
  onStats: (c: AdminCouponDto) => void;
  onDisable: (c: AdminCouponDto) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (coupons.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessun codice presente.</p>;
  }
  return (
    <DataList
      data={coupons}
      columns={buildColumns(onStats, onDisable)}
      rowKey={(c) => c.promotionCodeId}
      renderMobile={(c) => <MobileRow coupon={c} onStats={onStats} onDisable={onDisable} />}
    />
  );
}

export function CouponsTab(): ReactElement {
  const [coupons, setCoupons] = useState<AdminCouponDto[]>([]);
  const [plans, setPlans] = useState<PlanResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeOnly, setActiveOnly] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [redemptionsFor, setRedemptionsFor] = useState<AdminCouponDto | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const [list, planList] = await Promise.all([
        api<AdminCouponDto[]>(`/admin/coupons${activeOnly ? '?active=true' : ''}`),
        api<PlanResponseDto[]>('/plans').catch(() => [] as PlanResponseDto[]),
      ]);
      setCoupons(list);
      setPlans(planList);
    } finally {
      setLoading(false);
    }
  }, [activeOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDisable(c: AdminCouponDto): Promise<void> {
    try {
      await api<AdminCouponDto>(`/admin/coupons/${c.promotionCodeId}/disable`, { method: 'PATCH' });
      toast.success(`Codice ${c.code} disattivato`);
      void load();
    } catch {
      toast.error('Errore nella disattivazione');
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
        <CardTitle>Codici sconto</CardTitle>
        <HeaderControls
          activeOnly={activeOnly}
          onActiveToggle={setActiveOnly}
          onReload={() => {
            void load();
          }}
          createOpen={createOpen}
          setCreateOpen={setCreateOpen}
          plans={plans}
          onCreated={() => {
            setCreateOpen(false);
            void load();
          }}
        />
      </CardHeader>
      <CardContent>
        <CouponsBody
          loading={loading}
          coupons={coupons}
          onStats={(c) => {
            setRedemptionsFor(c);
          }}
          onDisable={(c) => {
            void handleDisable(c);
          }}
        />
      </CardContent>
      <RedemptionsDialog
        coupon={redemptionsFor}
        onClose={() => {
          setRedemptionsFor(null);
        }}
      />
    </Card>
  );
}
