import { type ReactElement } from 'react';
import { Calendar, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';

const priorityConfig: Record<string, { color: string; label: string }> = {
  alta: { color: 'bg-red-500', label: 'Alta' },
  media: { color: 'bg-amber-500', label: 'Media' },
  bassa: { color: 'bg-blue-500', label: 'Bassa' },
};

interface PriorityFiltersProps {
  priorities: string[];
  filterPriority: string | null;
  onToggle: (p: string) => void;
}

export function PriorityFilters({ priorities, filterPriority, onToggle }: PriorityFiltersProps): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="text-xs font-medium text-muted-foreground self-center mr-1">Priorità:</span>
      {priorities.map((p) => (
        <button
          key={p}
          onClick={() => {
            onToggle(p);
          }}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border',
            filterPriority === p
              ? `${priorityConfig[p]?.color ?? ''} text-white border-transparent`
              : 'bg-background text-muted-foreground border-muted hover:border-muted-foreground/30',
          )}
        >
          <span className={cn('h-2 w-2 rounded-full', filterPriority === p ? 'bg-white' : priorityConfig[p]?.color)} />
          {priorityConfig[p]?.label}
        </button>
      ))}
    </div>
  );
}

interface TypeFiltersProps {
  types: { value: string; label: string }[];
  filterType: string | null;
  onToggle: (t: string) => void;
}

export function TypeFilters({ types, filterType, onToggle }: TypeFiltersProps): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="text-xs font-medium text-muted-foreground self-center mr-1">Modulo:</span>
      {types.map((t) => (
        <button
          key={t.value}
          onClick={() => {
            onToggle(t.value);
          }}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-medium transition-colors border',
            filterType === t.value
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-background text-muted-foreground border-muted hover:border-muted-foreground/30',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

interface AgendaItem {
  id: string;
  title: string;
  priority: string;
  dueDate: string;
  module: string;
  status: string;
  type?: string;
  awaitingAdminResponse?: boolean;
  buildingName?: string;
}

interface AgendaItemCardProps {
  item: AgendaItem;
  onClick: () => void;
}

const FINANCE_MODULES = new Set(['Finanze', 'Morosità', 'Rate', 'Pagamenti']);

function resolveItemStatus(item: AgendaItem, isOverdue: boolean): string {
  if (isOverdue && FINANCE_MODULES.has(item.module) && item.status !== 'paid' && item.status !== 'resolved') {
    return 'scaduta';
  }
  const map: Record<string, string> = { pending: 'in_attesa', in_progress: 'in_lavorazione' };
  return map[item.status] ?? 'programmata';
}

export function AgendaItemCard({ item, onClick }: AgendaItemCardProps): ReactElement {
  const pConfig = priorityConfig[item.priority];
  const isOverdue = new Date(item.dueDate) < new Date();
  const badgeStatus = resolveItemStatus(item, isOverdue);

  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
      <CardContent className="py-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div className={cn('w-1 h-12 rounded-full flex-shrink-0', pConfig?.color)} />
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold truncate">{item.title}</h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-0.5">
                {item.buildingName && <span className="font-medium">{item.buildingName}</span>}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(item.dueDate).toLocaleDateString('it-IT', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                {isOverdue && (
                  <span className="inline-flex items-center gap-1 text-red-500 font-medium">
                    <AlertTriangle className="h-3 w-3" />
                    Scaduto
                  </span>
                )}
                {item.awaitingAdminResponse && (
                  <span
                    className="inline-flex items-center gap-1 text-amber-700 font-medium"
                    title="Ticket in attesa di risposta admin oltre la soglia"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    In attesa risposta
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap sm:flex-shrink-0 pl-5 sm:pl-0">
            <Badge variant="secondary">{item.module}</Badge>
            <StatusBadge status={badgeStatus} />
            <ArrowUpRight className="h-4 w-4 text-muted-foreground hidden sm:block" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
