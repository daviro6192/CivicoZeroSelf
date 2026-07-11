'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { ShieldPlus, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

import { TextField } from '@/components/ui/text-field';
interface SuperuserRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

const COLUMNS: DataListColumn<SuperuserRow>[] = [
  {
    header: 'Nome',
    cell: (s) => (
      <span className="font-medium">
        {s.firstName} {s.lastName}
      </span>
    ),
  },
  { header: 'Email', cell: (s) => <span className="text-muted-foreground">{s.email}</span> },
  {
    header: 'Stato',
    cell: (s) => (
      <Badge
        variant="outline"
        className={
          s.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
        }
      >
        {s.isActive ? 'Attivo' : 'Disattivato'}
      </Badge>
    ),
  },
  {
    header: 'Creato il',
    cell: (s) => new Date(s.createdAt).toLocaleDateString('it-IT'),
  },
];

function renderSuperuserMobile(s: SuperuserRow): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="font-semibold text-sm">
          {s.firstName} {s.lastName}
        </p>
        <Badge
          variant="outline"
          className={
            s.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
          }
        >
          {s.isActive ? 'Attivo' : 'Disattivato'}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground truncate">{s.email}</p>
      <p className="text-xs text-muted-foreground mt-2">Creato {new Date(s.createdAt).toLocaleDateString('it-IT')}</p>
    </>
  );
}

interface InviteState {
  open: boolean;
  firstName: string;
  lastName: string;
  email: string;
  saving: boolean;
}

const EMPTY_INVITE: InviteState = { open: false, firstName: '', lastName: '', email: '', saving: false };

function useSuperusers(): {
  rows: SuperuserRow[];
  loading: boolean;
  reload: () => Promise<void>;
} {
  const [rows, setRows] = useState<SuperuserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try {
      const data = await api<SuperuserRow[]>('/admin/superusers');
      setRows(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { rows, loading, reload };
}

export function SuperusersSection(): ReactElement {
  const { rows, loading, reload } = useSuperusers();
  const [invite, setInvite] = useState(EMPTY_INVITE);

  const submit = async (): Promise<void> => {
    setInvite((p) => ({ ...p, saving: true }));
    try {
      await api('/admin/superusers/invite', {
        method: 'POST',
        body: JSON.stringify({
          firstName: invite.firstName.trim(),
          lastName: invite.lastName.trim(),
          email: invite.email.trim(),
        }),
      });
      toast.success('Superadmin invitato, link di setup inviato via email');
      setInvite(EMPTY_INVITE);
      await reload();
    } catch {
      setInvite((p) => ({ ...p, saving: false }));
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <ShieldPlus className="h-5 w-5 text-primary" />
              Superadmin
            </CardTitle>
            <Button
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => {
                setInvite({ ...EMPTY_INVITE, open: true });
              }}
            >
              Invita superadmin
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <DataList data={rows} columns={COLUMNS} rowKey={(s) => s.id} renderMobile={renderSuperuserMobile} />
          )}
        </CardContent>
      </Card>
      <InviteDialog state={invite} setState={setInvite} onSubmit={submit} />
    </>
  );
}

function InviteFields({
  state,
  setState,
}: {
  state: InviteState;
  setState: React.Dispatch<React.SetStateAction<InviteState>>;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <TextField
        label="Nome"
        type="text"
        value={state.firstName}
        placeholder="Mario"
        onChange={(e) => {
          setState((p) => ({ ...p, firstName: e.target.value }));
        }}
      />
      <TextField
        label="Cognome"
        type="text"
        value={state.lastName}
        placeholder="Rossi"
        onChange={(e) => {
          setState((p) => ({ ...p, lastName: e.target.value }));
        }}
      />
      <TextField
        label="Email"
        type="email"
        value={state.email}
        placeholder="mario@civicozero.app"
        onChange={(e) => {
          setState((p) => ({ ...p, email: e.target.value }));
        }}
      />
    </div>
  );
}

function InviteDialog({
  state,
  setState,
  onSubmit,
}: {
  state: InviteState;
  setState: React.Dispatch<React.SetStateAction<InviteState>>;
  onSubmit: () => Promise<void>;
}): ReactElement {
  const canSubmit =
    state.firstName.trim().length >= 2 && state.lastName.trim().length >= 2 && state.email.includes('@');
  return (
    <Dialog
      open={state.open}
      onOpenChange={(open) => {
        if (!open) {
          setState(EMPTY_INVITE);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invita un nuovo superadmin</DialogTitle>
        </DialogHeader>
        <InviteFields state={state} setState={setState} />
        <p className="text-xs text-muted-foreground">
          L utente riceverà una email con il link per impostare la password e accedere come superadmin.
        </p>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setState(EMPTY_INVITE);
            }}
          >
            Annulla
          </Button>
          <Button
            disabled={!canSubmit || state.saving}
            onClick={() => {
              void onSubmit();
            }}
          >
            {state.saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Invia invito
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
