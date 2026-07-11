import { type ReactElement } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type StatusVariant = 'success' | 'destructive' | 'warning' | 'info' | 'default';

interface StatusConfig {
  variant: StatusVariant;
  label: string;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  pagata: { variant: 'success', label: 'Pagata' },
  pagato: { variant: 'success', label: 'Pagato' },
  completato: { variant: 'success', label: 'Completato' },
  completata: { variant: 'success', label: 'Completata' },
  risolto: { variant: 'success', label: 'Risolto' },
  risolta: { variant: 'success', label: 'Risolta' },
  attiva: { variant: 'success', label: 'Attiva' },
  conclusa: { variant: 'success', label: 'Conclusa' },

  non_pagata: { variant: 'destructive', label: 'Non Pagata' },
  non_pagato: { variant: 'destructive', label: 'Non Pagato' },
  aperto: { variant: 'destructive', label: 'Aperto' },
  aperta: { variant: 'destructive', label: 'Aperta' },
  critico: { variant: 'destructive', label: 'Critico' },
  moroso: { variant: 'destructive', label: 'Moroso' },

  in_scadenza: { variant: 'warning', label: 'In Scadenza' },
  scaduta: { variant: 'destructive', label: 'Scaduta' },
  in_attesa: { variant: 'warning', label: 'In Attesa' },
  convocata: { variant: 'warning', label: 'Convocata' },
  parziale: { variant: 'warning', label: 'Parziale' },

  in_lavorazione: { variant: 'info', label: 'In Lavorazione' },
  in_corso: { variant: 'info', label: 'In Corso' },
  programmata: { variant: 'info', label: 'Programmato' },
  assegnato: { variant: 'info', label: 'Assegnato' },

  bozza: { variant: 'default', label: 'Bozza' },
  annullato: { variant: 'default', label: 'Annullato' },
  annullata: { variant: 'default', label: 'Annullata' },
  deserta: { variant: 'warning', label: 'Deserta' },

  paid: { variant: 'success', label: 'Pagata' },
  unpaid: { variant: 'destructive', label: 'Non Pagata' },
  due_soon: { variant: 'warning', label: 'In Scadenza' },
  partially_paid: { variant: 'warning', label: 'Parziale' },
};

const VARIANT_STYLES: Record<StatusVariant, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  destructive: 'bg-red-50 text-red-700 border-red-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  default: 'bg-muted text-muted-foreground',
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps): ReactElement {
  const config = STATUS_MAP[status] ?? { variant: 'default' as StatusVariant, label: status };

  return (
    <Badge variant="outline" className={cn(VARIANT_STYLES[config.variant], className)}>
      {config.label}
    </Badge>
  );
}
