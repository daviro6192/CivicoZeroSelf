'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import type { AdminCouponDto, AdminCouponRedemptionDto } from '@civicozero/shared/dto/admin';
import { fmtAmountDiscount, fmtDate } from './_coupon-utils';

interface Props {
  coupon: AdminCouponDto | null;
  onClose: () => void;
}

export function RedemptionsDialog({ coupon, onClose }: Props): ReactElement {
  const [data, setData] = useState<AdminCouponRedemptionDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!coupon) {
      return;
    }
    setLoading(true);
    void api<AdminCouponRedemptionDto[]>(`/admin/coupons/${coupon.promotionCodeId}/redemptions`)
      .then((d) => {
        setData(d);
      })
      .catch(() => {
        setData([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [coupon]);

  const totalDiscount = data.reduce((s, r) => s + r.amountDiscounted, 0);
  const currency = data[0]?.currency ?? 'eur';

  return (
    <Dialog
      open={coupon !== null}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-8 break-words">
            Statistiche codice <span className="font-mono break-all">{coupon?.code}</span>
          </DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <RedemptionsContent
            timesRedeemed={coupon?.timesRedeemed ?? 0}
            totalDiscount={totalDiscount}
            currency={currency}
            data={data}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RedemptionsContent({
  timesRedeemed,
  totalDiscount,
  currency,
  data,
}: {
  timesRedeemed: number;
  totalDiscount: number;
  currency: string;
  data: AdminCouponRedemptionDto[];
}): ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Riscatti</p>
          <p className="text-2xl font-semibold">{timesRedeemed}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Totale scontato</p>
          <p className="text-2xl font-semibold tabular-nums">{fmtAmountDiscount(totalDiscount, currency)}</p>
        </div>
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessun riscatto trovato.</p>
      ) : (
        <RedemptionList data={data} />
      )}
    </div>
  );
}

function RedemptionList({ data }: { data: AdminCouponRedemptionDto[] }): ReactElement {
  return (
    <div className="border rounded-md divide-y max-h-80 overflow-y-auto">
      {data.map((r) => (
        <div key={r.invoiceId} className="flex items-center justify-between p-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium truncate">{r.studioName ?? r.studioId ?? '—'}</p>
            <p className="text-xs text-muted-foreground font-mono truncate">{r.invoiceId}</p>
          </div>
          <div className="text-right shrink-0 ml-3">
            <p className="font-medium tabular-nums">{fmtAmountDiscount(r.amountDiscounted, r.currency)}</p>
            <p className="text-xs text-muted-foreground">{fmtDate(r.paidAt)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
