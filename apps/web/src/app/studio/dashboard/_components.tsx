import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Building2,
  Users,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Info,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ComboSelect } from '@/components/ui/combo-select';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';

interface FilterOption {
  id: string;
  label: string;
}

interface DashboardStatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  href: string;
  iconBg: string;
  children?: React.ReactNode;
}

function DashboardStatCard({ icon: Icon, label, value, href, iconBg, children }: DashboardStatCardProps): ReactElement {
  return (
    <Card className="h-full border-gray-200 hover:shadow-md hover:border-primary/30 transition-all">
      <CardContent className="h-full flex flex-col pt-5 pb-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <Link href={href} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground truncate">
            {label}
          </Link>
          <div
            className={cn(
              'h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm text-white',
              iconBg,
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <Link href={href}>
          <p className="text-3xl font-bold truncate">{value}</p>
        </Link>
        <div className="mt-auto">{children}</div>
      </CardContent>
    </Card>
  );
}

function BuildingFilterCombo({
  placeholder,
  options,
  onSelect,
}: {
  placeholder: string;
  options: FilterOption[];
  onSelect: (id: string) => void;
}): ReactElement {
  const [value, setValue] = useState('');
  const items = options.map((o) => ({ value: o.id, label: o.label }));
  return (
    <div className="mt-3">
      <ComboSelect
        options={items}
        value={value}
        searchable
        placeholder={placeholder}
        onChange={(v): void => {
          setValue(v);
          if (v) {
            onSelect(v);
          }
        }}
      />
    </div>
  );
}

export function BuildingsStatCard({
  count,
  options,
  loading,
}: {
  count: number | undefined;
  options: FilterOption[];
  loading: boolean;
}): ReactElement {
  const router = useRouter();
  return (
    <DashboardStatCard
      icon={Building2}
      label="Immobili"
      value={loading ? '...' : (count ?? 0)}
      href="/studio/immobili"
      iconBg="bg-violet-500"
    >
      <BuildingFilterCombo
        placeholder="Vai a immobile"
        options={options}
        onSelect={(id): void => {
          router.push(`/studio/immobili/${id}`);
        }}
      />
    </DashboardStatCard>
  );
}

export function CondominiStatCard({
  count,
  condominoOptions,
  loading,
}: {
  count: number | undefined;
  condominoOptions: FilterOption[];
  loading: boolean;
}): ReactElement {
  const router = useRouter();
  return (
    <DashboardStatCard
      icon={Users}
      label="Condomini"
      value={loading ? '...' : (count ?? 0)}
      href="/studio/condomini"
      iconBg="bg-primary"
    >
      <BuildingFilterCombo
        placeholder="Vai a condomino"
        options={condominoOptions}
        onSelect={(id): void => {
          router.push(`/studio/condomini/${id}`);
        }}
      />
    </DashboardStatCard>
  );
}

export function OpenTicketsStatCard({
  count,
  delta,
  recentTitles,
  loading,
}: {
  count: number | undefined;
  delta: number | undefined;
  recentTitles: string[];
  loading: boolean;
}): ReactElement {
  const deltaText = typeof delta === 'number' ? formatDelta(delta) : null;
  return (
    <DashboardStatCard
      icon={MessageSquare}
      label="Ticket Aperti"
      value={loading ? '...' : (count ?? 0)}
      href="/studio/ticket"
      iconBg="bg-amber-500"
    >
      {deltaText && <p className="text-xs font-medium text-amber-600 mt-1">{deltaText}</p>}
      {recentTitles.length > 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 mb-1">Preview Nuovi</p>
          <p className="text-xs text-amber-900 truncate">
            {recentTitles.map((t, i) => (
              <span key={i}>
                {i > 0 && ', '}[{t}]
              </span>
            ))}
          </p>
        </div>
      )}
    </DashboardStatCard>
  );
}

function formatDelta(delta: number): string {
  if (delta === 0) {
    return 'invariato rispetto a ieri';
  }
  const sign = delta > 0 ? '+' : '';
  return `(${sign}${String(delta)} rispetto a ieri)`;
}

export function DelinquencyStatCard({
  total,
  trend,
  loading,
}: {
  total: number | undefined;
  trend: { month: string; amount: number }[];
  loading: boolean;
}): ReactElement {
  const display = loading
    ? '...'
    : (total ?? 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  return (
    <DashboardStatCard
      icon={AlertTriangle}
      label="Morosità"
      value={display}
      href="/studio/morosita"
      iconBg="bg-rose-500"
    >
      {trend.length > 0 && <MiniBarChart data={trend} />}
    </DashboardStatCard>
  );
}

function MiniBarChart({ data }: { data: { month: string; amount: number }[] }): ReactElement {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <div className="mt-3">
      <div className="flex items-end gap-1 h-12">
        {data.map((d) => {
          const heightPct = Math.max(8, Math.round((d.amount / max) * 100));
          return (
            <div key={d.month} className="flex-1 bg-blue-300 rounded-sm" style={{ height: `${String(heightPct)}%` }} />
          );
        })}
      </div>
      <div className="flex gap-1 mt-1">
        {data.map((d) => (
          <span key={d.month} className="flex-1 text-[9px] text-muted-foreground text-center truncate">
            {d.month.slice(5)}
          </span>
        ))}
      </div>
    </div>
  );
}

interface UrgencyStyle {
  border: string;
  bg: string;
  label: string;
  badge: string;
}

const urgencyStyles: Record<string, UrgencyStyle> = {
  alta: {
    border: 'border-l-4 border-red-500',
    bg: 'bg-red-50/60 hover:bg-red-50',
    label: 'Urgente',
    badge: 'bg-red-100 text-red-700',
  },
  media: {
    border: 'border-l-4 border-amber-500',
    bg: 'bg-amber-50/60 hover:bg-amber-50',
    label: 'Scadenza',
    badge: 'bg-amber-100 text-amber-700',
  },
  bassa: {
    border: 'border-l-4 border-blue-400',
    bg: 'bg-blue-50/60 hover:bg-blue-50',
    label: 'Informativo',
    badge: 'bg-blue-100 text-blue-700',
  },
};

const FALLBACK_URGENCY: UrgencyStyle = {
  border: 'border-l-4 border-blue-400',
  bg: 'bg-blue-50/60 hover:bg-blue-50',
  label: 'Informativo',
  badge: 'bg-blue-100 text-blue-700',
};

function urgencyOf(priority: string): UrgencyStyle {
  return urgencyStyles[priority] ?? FALLBACK_URGENCY;
}

const moduleLinks: Record<string, string> = {
  Ticket: '/studio/ticket',
  Manutenzioni: '/studio/interventi',
  Assemblee: '/studio/assemblee',
  Finanze: '/studio/finanze',
  Documenti: '/studio/documenti',
  Comunicazioni: '/studio/comunicazioni',
  Morosità: '/studio/morosita',
};

interface AgendaItem {
  id: string;
  title: string;
  dueDate: string;
  priority: string;
  module: string;
  linkedId?: string;
  buildingId?: string;
  buildingName?: string;
}

function resolveAgendaHref(item: AgendaItem): string {
  const basePath = moduleLinks[item.module] ?? '/studio/dashboard';
  const buildingScopedModules = ['Finanze', 'Morosità', 'Rate', 'Pagamenti'];
  if (buildingScopedModules.includes(item.module) && item.buildingId) {
    return `/studio/immobili/${item.buildingId}?tab=finanze`;
  }
  if (buildingScopedModules.includes(item.module)) {
    return '/studio/finanze';
  }
  const noDetailModules = ['Comunicazioni', 'Documenti'];
  return item.linkedId && !noDetailModules.includes(item.module) ? `${basePath}/${item.linkedId}` : basePath;
}

export function AgendaSection({ items }: { items: AgendaItem[] }): ReactElement {
  return (
    <Card className="lg:col-span-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          Da Fare Oggi
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.map((item) => {
            const href = resolveAgendaHref(item);
            const urgency = urgencyOf(item.priority);
            return (
              <Link
                key={item.id}
                href={href}
                className={cn(
                  'flex items-center gap-3 px-3 py-3 rounded-r-xl rounded-l transition-colors',
                  urgency.border,
                  urgency.bg,
                )}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  {item.buildingName ? (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.buildingName}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Scadenza: {new Date(item.dueDate).toLocaleDateString('it-IT')}
                  </p>
                </div>
                <span
                  className={cn('text-[11px] font-semibold uppercase tracking-wide px-2 py-1 rounded', urgency.badge)}
                >
                  {urgency.label}
                </span>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

interface QuickAction {
  label: string;
  icon: React.ElementType;
  to: string;
  color: string;
}

export function QuickActionsCard({ actions }: { actions: QuickAction[] }): ReactElement {
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Azioni Rapide</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          {actions.map((action) => (
            <Link
              key={action.label}
              href={action.to}
              className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <div
                className={cn(
                  'h-14 w-14 rounded-full flex items-center justify-center shadow-sm text-white',
                  action.color,
                )}
              >
                <action.icon className="h-6 w-6" />
              </div>
              <span className="text-xs sm:text-sm font-medium text-foreground text-center w-full truncate">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface Ticket {
  id: string;
  title: string;
  buildingName: string;
  condominoName: string;
  status: string;
  priority?: string;
}

interface StatusVisual {
  icon: LucideIcon;
  className: string;
  label: string;
}

const TICKET_STATUS_VISUAL: Record<string, StatusVisual> = {
  aperto: { icon: AlertTriangle, className: 'bg-red-100 text-red-600', label: 'Aperto' },
  in_lavorazione: { icon: Clock, className: 'bg-amber-100 text-amber-600', label: 'In lavorazione' },
  risolto: { icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-600', label: 'Risolto' },
  completato: { icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-600', label: 'Completato' },
};

const FALLBACK_STATUS_VISUAL: StatusVisual = {
  icon: Info,
  className: 'bg-blue-100 text-blue-600',
  label: 'Info',
};

function ticketStatusVisual(status: string): StatusVisual {
  return TICKET_STATUS_VISUAL[status] ?? FALLBACK_STATUS_VISUAL;
}

export function RecentTicketsCard({
  tickets,
  onNavigate,
}: {
  tickets: Ticket[];
  onNavigate: (path: string) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle>Ticket Recenti</CardTitle>
          <Link href="/studio/ticket" className="text-sm text-primary font-medium">
            Vedi tutti
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tickets.map((ticket) => {
            const urgency = urgencyOf(ticket.priority ?? 'bassa');
            const statusVis = ticketStatusVisual(ticket.status);
            const StatusIcon = statusVis.icon;
            return (
              <div
                key={ticket.id}
                className={cn(
                  'flex items-start justify-between gap-3 px-3 py-3 rounded-r-xl rounded-l cursor-pointer transition-colors',
                  urgency.border,
                  urgency.bg,
                )}
                onClick={() => {
                  onNavigate(`/studio/ticket/${ticket.id}`);
                }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug line-clamp-2">{ticket.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {ticket.buildingName} &middot; {ticket.condominoName}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{statusVis.label}</p>
                </div>
                <span
                  className={cn(
                    'h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0',
                    statusVis.className,
                  )}
                  aria-label={statusVis.label}
                >
                  <StatusIcon className="h-4 w-4" />
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

interface Assembly {
  id: string;
  title: string;
  buildingName: string;
  date: string;
  time: string;
  type: string;
  status: string;
}

const WEEKDAY_LABELS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'] as const;

function isoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${String(y)}-${m}-${dd}`;
}

const MONTH_LABELS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
] as const;

interface CalendarCell {
  key: string;
  day: number | null;
  iso: string | null;
}

function buildCells(year: number, month: number): CalendarCell[] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ key: `pad-${String(i)}`, day: null, iso: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoDay(new Date(year, month, d));
    cells.push({ key: iso, day: d, iso });
  }
  return cells;
}

function CalendarHeader({
  year,
  month,
  onPrev,
  onNext,
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
}): ReactElement {
  return (
    <div className="flex items-center justify-between mb-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Mese precedente"
        className="h-6 w-6 rounded hover:bg-gray-100 flex items-center justify-center"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="text-xs font-semibold">
        {MONTH_LABELS[month]} {year}
      </span>
      <button
        type="button"
        onClick={onNext}
        aria-label="Mese successivo"
        className="h-6 w-6 rounded hover:bg-gray-100 flex items-center justify-center"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function MiniCalendar({
  assemblyDates,
  onDayClick,
}: {
  assemblyDates: Set<string>;
  onDayClick: (iso: string) => void;
}): ReactElement {
  const now = new Date();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const cells = buildCells(view.year, view.month);
  const todayIso = isoDay(now);

  const goPrev = (): void => {
    setView((p) => (p.month === 0 ? { year: p.year - 1, month: 11 } : { ...p, month: p.month - 1 }));
  };
  const goNext = (): void => {
    setView((p) => (p.month === 11 ? { year: p.year + 1, month: 0 } : { ...p, month: p.month + 1 }));
  };

  return (
    <div className="select-none">
      <CalendarHeader year={view.year} month={view.month} onPrev={goPrev} onNext={goNext} />
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAY_LABELS.map((label, i) => (
          <span key={i} className="text-[10px] font-semibold text-muted-foreground text-center">
            {label}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c) => {
          if (!c.iso) {
            return <span key={c.key} />;
          }
          const iso = c.iso;
          const hasAssembly = assemblyDates.has(iso);
          const isToday = iso === todayIso;
          return (
            <button
              key={c.key}
              type="button"
              onClick={(): void => {
                onDayClick(iso);
              }}
              className={cn(
                'h-7 w-7 text-xs rounded flex items-center justify-center transition-colors',
                hasAssembly && 'bg-amber-200 text-amber-900 font-semibold hover:bg-amber-300',
                !hasAssembly && 'hover:bg-gray-100',
                isToday && 'ring-2 ring-primary',
              )}
            >
              {c.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function UpcomingAssembliesCard({
  assemblies,
  onNavigate,
}: {
  assemblies: Assembly[];
  onNavigate: (path: string) => void;
}): ReactElement {
  const dateMap = new Map<string, Assembly>();
  for (const a of assemblies) {
    if (a.date && !dateMap.has(a.date)) {
      dateMap.set(a.date, a);
    }
  }
  const handleDayClick = (iso: string): void => {
    const match = dateMap.get(iso);
    if (match) {
      onNavigate(`/studio/assemblee/${match.id}`);
    } else {
      onNavigate(`/studio/assemblee/nuova?date=${iso}`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle>Prossime Assemblee</CardTitle>
          <Link href="/studio/assemblee" className="text-sm text-primary font-medium">
            Vedi tutte
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="w-full md:w-56 md:border-r md:pr-4 flex-shrink-0">
            <MiniCalendar assemblyDates={new Set(dateMap.keys())} onDayClick={handleDayClick} />
          </div>
          {assemblies.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center flex-1">Nessuna assemblea in programma</p>
          ) : (
            <div className="space-y-2 flex-1 min-w-0">
              {assemblies.map((assembly) => (
                <div
                  key={assembly.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2.5 rounded-xl bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => {
                    onNavigate(`/studio/assemblee/${assembly.id}`);
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1.5 sm:hidden">
                      <Badge variant={assembly.type === 'straordinaria' ? 'outline' : 'secondary'}>
                        {assembly.type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria'}
                      </Badge>
                      <StatusBadge status={assembly.status} />
                    </div>
                    <p className="text-sm font-medium break-words">{assembly.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {assembly.buildingName}
                      {assembly.date && (
                        <>
                          {' '}
                          &middot; {new Date(assembly.date).toLocaleDateString('it-IT')} ore {assembly.time}
                        </>
                      )}
                    </p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 shrink-0">
                    <Badge variant={assembly.type === 'straordinaria' ? 'outline' : 'secondary'}>
                      {assembly.type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria'}
                    </Badge>
                    <StatusBadge status={assembly.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
