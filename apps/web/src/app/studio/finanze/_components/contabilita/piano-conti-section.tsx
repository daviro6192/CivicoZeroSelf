'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import type { AccountResponseDto } from '@civicozero/shared/dto/finance';
import { AccountGroupCard, PianoContiEmpty, groupAccounts, type AccountRowActions } from './piano-conti-views';
import { AccountDialog, NotaDialog } from './account-dialogs';

interface PianoContiSectionProps {
  buildingId: string;
  readOnly?: boolean;
}

function useAccounts(buildingId: string): {
  accounts: AccountResponseDto[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [accounts, setAccounts] = useState<AccountResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!buildingId) {
      setAccounts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setAccounts(await api<AccountResponseDto[]>(`/accounting/accounts?buildingId=${buildingId}`));
    } catch {
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { accounts, loading, reload };
}

export function PianoContiSection({ buildingId, readOnly = false }: PianoContiSectionProps): ReactElement {
  const { accounts, loading, reload } = useAccounts(buildingId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AccountResponseDto | null>(null);
  const [notaTarget, setNotaTarget] = useState<AccountResponseDto | null>(null);

  const handleSeed = async (): Promise<void> => {
    try {
      await api('/accounting/accounts/seed', { method: 'POST', body: JSON.stringify({ buildingId }) });
      toast.success('Piano dei conti creato');
      await reload();
    } catch {}
  };

  const handleDelete = async (account: AccountResponseDto): Promise<void> => {
    try {
      await api(`/accounting/accounts/${account.id}`, { method: 'DELETE' });
      toast.success('Conto disattivato');
      await reload();
    } catch {}
  };

  const actions: AccountRowActions | undefined = readOnly
    ? undefined
    : {
        onEdit: (account): void => {
          setEditing(account);
          setDialogOpen(true);
        },
        onNota: setNotaTarget,
        onDelete: (account): void => {
          void handleDelete(account);
        },
      };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (accounts.length === 0) {
    const seed = (): void => {
      void handleSeed();
    };
    return <PianoContiEmpty onSeed={readOnly ? undefined : seed} />;
  }

  return (
    <div className="space-y-4">
      {!readOnly && (
        <NewAccountButton
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        />
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {groupAccounts(accounts).map((group) => (
          <AccountGroupCard key={group.parent.id} group={group} actions={actions} />
        ))}
      </div>
      <AccountDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        buildingId={buildingId}
        accounts={accounts}
        editing={editing}
        onSaved={() => void reload()}
      />
      <NotaDialog
        account={notaTarget}
        onOpenChange={(v) => {
          if (!v) {
            setNotaTarget(null);
          }
        }}
        onSaved={() => void reload()}
      />
    </div>
  );
}

function NewAccountButton({ onClick }: { onClick: () => void }): ReactElement {
  return (
    <div className="flex justify-end">
      <Button size="sm" onClick={onClick}>
        <Plus className="mr-2 h-4 w-4" />
        Nuovo conto
      </Button>
    </div>
  );
}
