'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Lock, Unlock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import type { BalanceSheetResponseDto } from '@civicozero/shared/dto/finance';

interface Props {
  balanceSheetId: string | null;
  onChanged?: () => void;
}

function LockDialog({
  open,
  onOpenChange,
  busy,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  busy: boolean;
  onConfirm: (reason: string) => void;
}): ReactElement {
  const [reason, setReason] = useState('Approvato in assemblea');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Blocca bilancio</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-sm text-muted-foreground">
            Una volta bloccato, il bilancio non potrà essere modificato finché non verrà sbloccato.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="lock-reason">Motivo (opzionale)</Label>
            <Input
              id="lock-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              maxLength={200}
            />
          </div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={busy}
          >
            Annulla
          </Button>
          <Button
            onClick={() => {
              onConfirm(reason);
            }}
            disabled={busy}
          >
            {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            <Lock className="h-4 w-4 mr-1" />
            Blocca
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UnlockDialog({
  open,
  onOpenChange,
  busy,
  reason,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  busy: boolean;
  reason?: string;
  onConfirm: () => void;
}): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sblocca bilancio</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 py-2 text-sm text-muted-foreground">
          <p>Il bilancio tornerà modificabile.</p>
          {reason && (
            <p>
              <span className="font-medium text-foreground">Motivo del blocco:</span> {reason}
            </p>
          )}
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={busy}
          >
            Annulla
          </Button>
          <Button onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            <Unlock className="h-4 w-4 mr-1" />
            Sblocca
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ButtonIcon({ busy, locked }: { busy: boolean; locked: boolean }): ReactElement {
  if (busy) {
    return <Loader2 className="h-4 w-4 mr-1 animate-spin" />;
  }
  if (locked) {
    return <Unlock className="h-4 w-4 mr-1" />;
  }
  return <Lock className="h-4 w-4 mr-1" />;
}

function useBalanceSheet(balanceSheetId: string | null): {
  bs: BalanceSheetResponseDto | null;
  setBs: (v: BalanceSheetResponseDto) => void;
} {
  const [bs, setBs] = useState<BalanceSheetResponseDto | null>(null);
  useEffect(() => {
    if (!balanceSheetId) {
      setBs(null);
      return;
    }
    let cancelled = false;
    api<BalanceSheetResponseDto>(`/balance-sheets/${balanceSheetId}`)
      .then((res) => {
        if (!cancelled) {
          setBs(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBs(null);
        }
      });
    return (): void => {
      cancelled = true;
    };
  }, [balanceSheetId]);
  return { bs, setBs };
}

export function BalanceSheetLockButton({ balanceSheetId, onChanged }: Props): ReactElement | null {
  const { bs, setBs } = useBalanceSheet(balanceSheetId);
  const [busy, setBusy] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);

  if (!balanceSheetId || !bs) {
    return null;
  }

  const isLocked = Boolean(bs.lockedAt);

  async function performAction(action: 'lock' | 'unlock', reason?: string): Promise<void> {
    setBusy(true);
    try {
      const updated = await api<BalanceSheetResponseDto>(`/balance-sheets/${balanceSheetId ?? ''}/${action}`, {
        method: 'POST',
        body: action === 'lock' ? JSON.stringify({ reason }) : undefined,
      });
      setBs(updated);
      toast.success(action === 'lock' ? 'Bilancio bloccato' : 'Bilancio sbloccato');
      onChanged?.();
      setLockOpen(false);
      setUnlockOpen(false);
    } catch {
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant={isLocked ? 'default' : 'outline'}
        size="sm"
        onClick={() => {
          if (isLocked) {
            setUnlockOpen(true);
          } else {
            setLockOpen(true);
          }
        }}
        title={isLocked ? (bs.lockedReason ?? 'Bilancio bloccato') : 'Blocca dopo approvazione'}
      >
        <ButtonIcon busy={busy} locked={isLocked} />
        {isLocked ? 'Sblocca' : 'Blocca'}
      </Button>
      <LockDialog
        open={lockOpen}
        onOpenChange={setLockOpen}
        busy={busy}
        onConfirm={(reason) => {
          void performAction('lock', reason);
        }}
      />
      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        busy={busy}
        reason={bs.lockedReason}
        onConfirm={() => {
          void performAction('unlock');
        }}
      />
    </>
  );
}
