'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ComboSelect } from '@/components/ui/combo-select';
import { api } from '@/lib/api-client';
import type { AccountResponseDto } from '@civicozero/shared/dto/finance';
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS, type AccountType } from '@civicozero/shared/types/enums';

interface AccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingId: string;
  accounts: AccountResponseDto[];
  editing: AccountResponseDto | null;
  onSaved: () => void;
}

interface AccountFormState {
  code: string;
  name: string;
  type: AccountType;
  parentId: string;
}

function AccountFormFields({
  form,
  setForm,
  isEditing,
  parents,
}: {
  form: AccountFormState;
  setForm: React.Dispatch<React.SetStateAction<AccountFormState>>;
  isEditing: boolean;
  parents: AccountResponseDto[];
}): ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[110px_1fr] gap-3">
        <div className="space-y-2">
          <Label htmlFor="account-code">Codice</Label>
          <Input
            id="account-code"
            value={form.code}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, code: e.target.value }));
            }}
            placeholder="5.13"
            maxLength={20}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-name">Nome</Label>
          <Input
            id="account-name"
            value={form.name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }));
            }}
            placeholder="Disinfestazione"
            maxLength={100}
          />
        </div>
      </div>
      {!isEditing && (
        <>
          <ComboSelect
            label="Tipo"
            value={form.type}
            onChange={(v) => {
              setForm((prev) => ({ ...prev, type: v as AccountType, parentId: '' }));
            }}
            options={ACCOUNT_TYPES.map((t) => ({ value: t, label: ACCOUNT_TYPE_LABELS[t] }))}
          />
          <ComboSelect
            label="Mastro (opzionale)"
            value={form.parentId}
            onChange={(v) => {
              setForm((prev) => ({ ...prev, parentId: v }));
            }}
            options={[
              { value: '', label: 'Nessun mastro' },
              ...parents.map((p) => ({ value: p.id, label: `${p.code} ${p.name}` })),
            ]}
          />
        </>
      )}
    </div>
  );
}

export function AccountDialog({
  open,
  onOpenChange,
  buildingId,
  accounts,
  editing,
  onSaved,
}: AccountDialogProps): ReactElement {
  const [form, setForm] = useState<AccountFormState>({ code: '', name: '', type: 'expense', parentId: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        type: editing?.type ?? 'expense',
        parentId: editing?.parentId ?? '',
      });
    }
  }, [open, editing]);

  const parents = accounts.filter((a) => !a.parentId && a.type === form.type);

  const handleSave = async (): Promise<void> => {
    if (!form.code.trim() || !form.name.trim()) {
      toast.error('Compila codice e nome del conto');
      return;
    }
    setSaving(true);
    try {
      const payload = editing
        ? { code: form.code.trim(), name: form.name.trim() }
        : {
            buildingId,
            code: form.code.trim(),
            name: form.name.trim(),
            type: form.type,
            parentId: form.parentId || undefined,
          };
      await api(editing ? `/accounting/accounts/${editing.id}` : '/accounting/accounts', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(editing ? 'Conto aggiornato' : 'Conto creato');
      onOpenChange(false);
      onSaved();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Modifica conto' : 'Nuovo conto'}</DialogTitle>
        </DialogHeader>
        <AccountFormFields form={form} setForm={setForm} isEditing={editing !== null} parents={parents} />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={saving}
          >
            Annulla
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? 'Salvataggio...' : 'Salva'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface NotaDialogProps {
  account: AccountResponseDto | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function NotaDialog({ account, onOpenChange, onSaved }: NotaDialogProps): ReactElement {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setText(account?.notaIntegrativa ?? '');
  }, [account]);

  const handleSave = async (): Promise<void> => {
    if (!account) {
      return;
    }
    setSaving(true);
    try {
      await api(`/accounting/accounts/${account.id}/nota-integrativa`, {
        method: 'PATCH',
        body: JSON.stringify({ text: text.trim() || undefined }),
      });
      toast.success('Nota integrativa salvata');
      onOpenChange(false);
      onSaved();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={account !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nota integrativa {account ? `— ${account.code} ${account.name}` : ''}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="nota-text">Testo mostrato nel rendiconto</Label>
          <Textarea
            id="nota-text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
            rows={5}
            maxLength={5000}
            placeholder="Dettagli e chiarimenti sulla voce di bilancio"
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={saving}
          >
            Annulla
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? 'Salvataggio...' : 'Salva'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
