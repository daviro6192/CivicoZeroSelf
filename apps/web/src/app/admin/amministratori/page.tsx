'use client';

import { useState, useEffect, useCallback, type ReactElement } from 'react';
import { Users, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { api, setAccessToken } from '@/lib/api-client';
import { toast } from 'sonner';
import type { AdminStudioResponseDto } from '@civicozero/shared/dto/admin';
import { StudioTable, type StudioRow } from './_components';
import { SuperusersSection } from './_invite-superuser';

function toStudioRow(s: AdminStudioResponseDto): StudioRow {
  return {
    id: s.id,
    name: s.name,
    adminName: '-',
    adminEmail: '-',
    plan: s.plan,
    buildingsCount: s.buildingsCount,
    isActive: s.subscriptionStatus === 'active' || s.subscriptionStatus === 'trialing',
  };
}

function StudioDetailDialog({
  studio,
  onClose,
}: {
  studio: AdminStudioResponseDto | null;
  onClose: () => void;
}): ReactElement {
  return (
    <Dialog open={studio !== null} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dettaglio Studio</DialogTitle>
        </DialogHeader>
        {studio && (
          <dl className="space-y-2 text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Nome</dt>
              <dd className="font-medium">{studio.name}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Città</dt>
              <dd>{studio.city || '-'}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Piano</dt>
              <dd>{studio.plan}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Stato Abbonamento</dt>
              <dd>{studio.subscriptionStatus ?? 'nessuno'}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Immobili</dt>
              <dd>{studio.buildingsCount}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Condomini</dt>
              <dd>{studio.condominiCount}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Staff</dt>
              <dd>{studio.staffCount}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-muted-foreground">Creato il</dt>
              <dd>{new Date(studio.createdAt).toLocaleDateString('it-IT')}</dd>
            </div>
          </dl>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Chiudi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

async function startImpersonate(id: string, router: ReturnType<typeof useRouter>): Promise<void> {
  if (
    !confirm(
      "Avvierai un accesso di assistenza come admin di questo studio. L'utente riceverà una notifica via email e tutte le azioni verranno tracciate. Continuare?",
    )
  ) {
    return;
  }
  try {
    const res = await api<{ accessToken: string; refreshToken: string; targetUserEmail: string }>(
      `/admin/studios/${id}/impersonate`,
      { method: 'POST' },
    );
    setAccessToken(res.accessToken);
    toast.success(`Accesso assistenza avviato come ${res.targetUserEmail}`);
    router.push('/studio');
  } catch {
    // api-client mostra gia un toast di errore
  }
}

export default function AmministratoriPage(): ReactElement {
  const [rows, setRows] = useState<StudioRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AdminStudioResponseDto | null>(null);
  const [resetting, setResetting] = useState<string | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const data = await api<AdminStudioResponseDto[]>('/admin/studios');
      setRows(data.map(toStudioRow));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleView = (id: string): void => {
    void api<AdminStudioResponseDto>(`/admin/studios/${id}`)
      .then(setDetail)
      .catch(() => {});
  };

  const handleImpersonate = (id: string): void => {
    void startImpersonate(id, router);
  };

  const handleResetPassword = (id: string): void => {
    if (!confirm("Inviare email di reset password all'amministratore di questo studio?")) {
      return;
    }
    setResetting(id);
    void api(`/admin/studios/${id}/reset-password`, { method: 'POST' })
      .then(() => {
        toast.success('Email di reset inviata');
      })
      .catch(() => {})
      .finally(() => {
        setResetting(null);
      });
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Elenco Studi
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <StudioTable
              rows={rows}
              onView={handleView}
              onImpersonate={handleImpersonate}
              onResetPassword={handleResetPassword}
              resettingId={resetting}
            />
          )}
        </CardContent>
      </Card>
      <SuperusersSection />
      <StudioDetailDialog
        studio={detail}
        onClose={() => {
          setDetail(null);
        }}
      />
    </div>
  );
}
