import { type ReactElement } from 'react';
import Link from 'next/link';
import { AlertCircle, ChevronRight, Bell, CheckCircle2, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';

interface QuickAction {
  label: string;
  icon: React.ElementType;
  href: string;
  color: string;
}

interface NavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  color: string;
}

interface Rate {
  amount: number;
  dueDate: string;
  status: string;
  unitId: string;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
}

const fmt = (val: number): string => val.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });

export function QuickActions({ actions }: { actions: QuickAction[] }): ReactElement {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {actions.map((action) => (
        <Link key={action.label} href={action.href} className="flex flex-col items-center gap-2 min-w-[72px]">
          <div className={cn('h-14 w-14 rounded-full flex items-center justify-center shadow-sm', action.color)}>
            <action.icon className="h-6 w-6" />
          </div>
          <span className="text-xs font-medium text-muted-foreground text-center whitespace-nowrap">
            {action.label}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function UnpaidAlert({ unpaidRates }: { unpaidRates: Rate[] }): ReactElement | null {
  if (unpaidRates.length === 0) {
    return null;
  }
  return (
    <Link href="/connect/finanze/rate" className="block">
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-amber-100 border border-amber-200 p-4 flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0">
          <AlertCircle className="h-6 w-6 text-amber-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-amber-800">
            {unpaidRates.length === 1 ? 'Hai una rata da pagare' : `Hai ${String(unpaidRates.length)} rate da pagare`}
          </p>
          <p className="text-sm text-amber-600 mt-0.5">
            Totale: {fmt(unpaidRates.reduce((sum, r) => sum + r.amount, 0))}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-amber-400 shrink-0" />
      </div>
    </Link>
  );
}

export function NextRateCard({ nextRate }: { nextRate: Rate }): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-muted-foreground">Prossima rata</p>
          <StatusBadge status={nextRate.status} />
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl sm:text-4xl font-mono font-bold">{fmt(nextRate.amount)}</p>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              Scadenza{' '}
              {new Date(nextRate.dueDate).toLocaleDateString('it-IT', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <Link href="/connect/finanze/rate">
            <Button variant="secondary" size="sm">
              Vedi Dettaglio
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function AllPaidBanner(): ReactElement {
  return (
    <div className="rounded-2xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 p-4 flex items-center gap-4">
      <div className="h-12 w-12 rounded-2xl bg-green-100 flex items-center justify-center shrink-0">
        <CheckCircle2 className="h-6 w-6 text-green-600" />
      </div>
      <div>
        <p className="text-base font-semibold text-green-800">Nessuna rata da pagare al momento</p>
        <p className="text-sm text-green-600">Riceverai una notifica quando verra emessa una nuova rata.</p>
      </div>
    </div>
  );
}

export function RecentActivity({
  notifications: notifs,
  typeIcons,
}: {
  notifications: Notification[];
  typeIcons: Record<string, typeof Bell>;
}): ReactElement {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">Attività recente</h2>
      <div className="space-y-3">
        {notifs.map((notif) => {
          const Icon = typeIcons[notif.type] ?? Bell;
          return (
            <div key={notif.id} className="flex items-start gap-3 p-3 rounded-xl bg-card border shadow-sm">
              <div
                className={cn(
                  'h-10 w-10 rounded-full flex items-center justify-center shrink-0',
                  notif.read ? 'bg-muted' : 'bg-primary/10',
                )}
              >
                <Icon className={cn('h-5 w-5', notif.read ? 'text-muted-foreground' : 'text-primary')} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn('text-sm font-medium leading-tight', notif.read ? 'text-muted-foreground' : '')}>
                  {notif.title}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{notif.body}</p>
              </div>
              {!notif.read && <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ExtraNavigation({ items }: { items: NavItem[] }): ReactElement {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">Altro</h2>
      <div className="grid grid-cols-3 gap-3">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-card border shadow-sm min-w-0"
          >
            <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center shrink-0', item.color)}>
              <item.icon className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-muted-foreground truncate w-full text-center">{item.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
