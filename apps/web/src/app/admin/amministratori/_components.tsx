import { type ReactElement } from 'react';
import { Eye, UserCog, KeyRound, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { cn } from '@/lib/utils';

export interface StudioRow {
  id: string;
  name: string;
  adminName: string;
  adminEmail: string;
  plan: string;
  buildingsCount: number;
  isActive: boolean;
}

const planColors: Record<string, string> = {
  Pro: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Freemium: 'bg-muted text-muted-foreground',
};

interface StudioTableProps {
  rows: StudioRow[];
  onView: (id: string) => void;
  onImpersonate: (id: string) => void;
  onResetPassword: (id: string) => void;
  resettingId?: string | null;
}

interface ActionsProps {
  rowId: string;
  resettingId?: string | null;
  onView: (id: string) => void;
  onImpersonate: (id: string) => void;
  onResetPassword: (id: string) => void;
}

function StudioActions({ rowId, resettingId, onView, onImpersonate, onResetPassword }: ActionsProps): ReactElement {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            onView(rowId);
          }}
        >
          <Eye className="h-4 w-4 mr-2" />
          Visualizza Dettaglio
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            onImpersonate(rowId);
          }}
        >
          <UserCog className="h-4 w-4 mr-2" />
          Impersona
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={resettingId === rowId}
          onClick={() => {
            onResetPassword(rowId);
          }}
        >
          <KeyRound className="h-4 w-4 mr-2" />
          {resettingId === rowId ? 'Invio...' : 'Reset Password'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PlanBadge({ plan }: { plan: string }): ReactElement {
  return (
    <Badge variant="outline" className={cn(planColors[plan])}>
      {plan}
    </Badge>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }): ReactElement {
  return (
    <Badge
      variant="outline"
      className={cn(
        isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200',
      )}
    >
      {isActive ? 'Attivo' : 'Disattivato'}
    </Badge>
  );
}

function buildColumns(props: Omit<StudioTableProps, 'rows'>): DataListColumn<StudioRow>[] {
  return [
    {
      header: 'Nome Studio',
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-muted-foreground">{r.adminEmail}</p>
        </div>
      ),
    },
    { header: 'Amministratore', cell: (r) => r.adminName },
    { header: 'Piano', cell: (r) => <PlanBadge plan={r.plan} /> },
    { header: 'Immobili', cell: (r) => r.buildingsCount },
    { header: 'Stato', cell: (r) => <StatusBadge isActive={r.isActive} /> },
    {
      header: '',
      headerClassName: 'text-right w-12',
      className: 'text-right',
      cell: (r) => (
        <StudioActions
          rowId={r.id}
          resettingId={props.resettingId}
          onView={props.onView}
          onImpersonate={props.onImpersonate}
          onResetPassword={props.onResetPassword}
        />
      ),
    },
  ];
}

function renderMobile(r: StudioRow, props: Omit<StudioTableProps, 'rows'>): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm truncate">{r.name}</p>
          <p className="text-xs text-muted-foreground truncate">{r.adminEmail}</p>
        </div>
        <StudioActions
          rowId={r.id}
          resettingId={props.resettingId}
          onView={props.onView}
          onImpersonate={props.onImpersonate}
          onResetPassword={props.onResetPassword}
        />
      </div>
      <p className="text-xs text-muted-foreground">{r.adminName}</p>
      <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
        <PlanBadge plan={r.plan} />
        <StatusBadge isActive={r.isActive} />
        <span className="text-muted-foreground ml-auto whitespace-nowrap">{r.buildingsCount} immobili</span>
      </div>
    </>
  );
}

export function StudioTable({
  rows,
  onView,
  onImpersonate,
  onResetPassword,
  resettingId,
}: StudioTableProps): ReactElement {
  const props = { onView, onImpersonate, onResetPassword, resettingId };
  return (
    <DataList
      data={rows}
      columns={buildColumns(props)}
      rowKey={(r) => r.id}
      renderMobile={(r) => renderMobile(r, props)}
    />
  );
}
