'use client';

import { type ReactElement } from 'react';
import { Pencil, Trash2, StickyNote, ListTree } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import type { AccountResponseDto } from '@civicozero/shared/dto/finance';
import { ACCOUNT_TYPE_LABELS } from '@civicozero/shared/types/enums';

export interface AccountRowActions {
  onEdit: (account: AccountResponseDto) => void;
  onNota: (account: AccountResponseDto) => void;
  onDelete: (account: AccountResponseDto) => void;
}

export interface AccountGroup {
  parent: AccountResponseDto;
  children: AccountResponseDto[];
}

export function groupAccounts(accounts: AccountResponseDto[]): AccountGroup[] {
  const parents = accounts.filter((a) => !a.parentId);
  return parents.map((parent) => ({
    parent,
    children: accounts.filter((a) => a.parentId === parent.id),
  }));
}

function AccountRow({ account, actions }: { account: AccountResponseDto; actions?: AccountRowActions }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm">
          <span className="font-mono text-xs text-muted-foreground">{account.code}</span> {account.name}
        </p>
        {account.notaIntegrativa && (
          <p className="truncate text-xs text-muted-foreground italic">{account.notaIntegrativa}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {account.linesCount > 0 && (
          <Badge variant="outline" className="tabular-nums">
            {account.linesCount}
          </Badge>
        )}
        {actions && (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              aria-label="Nota integrativa"
              onClick={() => {
                actions.onNota(account);
              }}
            >
              <StickyNote className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              aria-label="Modifica conto"
              onClick={() => {
                actions.onEdit(account);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-destructive"
              aria-label="Elimina conto"
              disabled={account.linesCount > 0}
              onClick={() => {
                actions.onDelete(account);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function AccountGroupCard({
  group,
  actions,
}: {
  group: AccountGroup;
  actions?: AccountRowActions;
}): ReactElement {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2 border-b pb-2">
          <p className="text-sm font-semibold">
            <span className="font-mono text-xs text-muted-foreground">{group.parent.code}</span> {group.parent.name}
          </p>
          <Badge variant="secondary">{ACCOUNT_TYPE_LABELS[group.parent.type]}</Badge>
        </div>
        <div className="divide-y">
          {group.children.map((child) => (
            <AccountRow key={child.id} account={child} actions={actions} />
          ))}
          {group.children.length === 0 && <p className="py-2 text-xs text-muted-foreground">Nessun sottoconto</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function PianoContiEmpty({ onSeed }: { onSeed?: () => void }): ReactElement {
  return (
    <EmptyState
      icon={ListTree}
      title="Piano dei conti non configurato"
      description="Crea il piano dei conti condominiale predefinito, potrai personalizzarlo in seguito."
      actionLabel={onSeed ? 'Crea piano dei conti predefinito' : undefined}
      onAction={onSeed}
    />
  );
}
