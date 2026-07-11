import { type ReactElement } from 'react';
import Link from 'next/link';
import {
  Building2,
  User,
  Tag,
  Flag,
  Calendar,
  Euro,
  Clock,
  CheckCircle,
  Phone,
  Mail,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

const priorityVariants: Record<string, 'destructive' | 'outline' | 'secondary'> = {
  alta: 'destructive',
  media: 'outline',
  bassa: 'secondary',
};

interface Maintenance {
  title: string;
  buildingName: string;
  category: string;
  priority: string;
  status: string;
  cost?: number;
  createdAt: string;
  scheduledDate?: string;
  startedAt?: string;
  completedDate?: string;
  description?: string;
  notes?: string;
  supplierId?: string;
}

interface Supplier {
  id: string;
  company: string;
  category: string;
  contact: string;
  phone: string;
  email: string;
}

function InfoField({
  icon: Icon,
  label,
  value,
  mono,
  link,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
  link?: string;
}): ReactElement {
  return (
    <div className="flex items-start gap-3">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />
      <div>
        <span className="text-xs text-muted-foreground uppercase">{label}</span>
        {link ? (
          <Link href={link} className="block text-sm font-medium text-primary hover:underline mt-0.5">
            {value}
          </Link>
        ) : (
          <p className={`text-sm font-medium mt-0.5 ${mono ? 'font-mono' : ''}`}>{value}</p>
        )}
      </div>
    </div>
  );
}

function TimelineStep({
  icon: Icon,
  label,
  date,
}: {
  icon: React.ElementType;
  label: string;
  date: string;
}): ReactElement {
  return (
    <div className="relative flex items-start gap-3">
      <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-background border-2 border-primary/30 flex items-center justify-center">
        <Icon className="h-3 w-3 text-primary" />
      </div>
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{new Date(date).toLocaleDateString('it-IT')}</p>
      </div>
    </div>
  );
}

export function MaintenanceInfoCard({
  maintenance,
  supplier,
}: {
  maintenance: Maintenance;
  supplier?: Supplier;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informazioni</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <InfoField icon={Building2} label="Immobile" value={maintenance.buildingName} />
          <InfoField
            icon={User}
            label="Fornitore"
            value={supplier ? supplier.company : 'Non assegnato'}
            link={supplier ? `/studio/fornitori/${supplier.id}` : undefined}
          />
          <InfoField icon={Tag} label="Categoria" value={maintenance.category} />
          <div className="flex items-start gap-3">
            <Flag className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div>
              <span className="text-xs text-muted-foreground uppercase">Priorità</span>
              <div className="mt-0.5">
                <Badge variant={priorityVariants[maintenance.priority] ?? 'secondary'}>{maintenance.priority}</Badge>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div>
              <span className="text-xs text-muted-foreground uppercase">Stato</span>
              <div className="mt-0.5">
                <StatusBadge status={maintenance.status} />
              </div>
            </div>
          </div>
          <InfoField icon={Euro} label="Costo" value={fmt(maintenance.cost ?? 0)} mono />
          <InfoField
            icon={Calendar}
            label="Data Creazione"
            value={new Date(maintenance.createdAt).toLocaleDateString('it-IT')}
          />
          {maintenance.scheduledDate && (
            <InfoField
              icon={Calendar}
              label="Data Programmata"
              value={new Date(maintenance.scheduledDate).toLocaleString('it-IT', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            />
          )}
          {maintenance.completedDate && (
            <InfoField
              icon={CheckCircle}
              label="Data Completamento"
              value={new Date(maintenance.completedDate).toLocaleDateString('it-IT')}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function DescriptionCard({ text }: { text?: string }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Descrizione</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground leading-relaxed">{text ?? '-'}</p>
      </CardContent>
    </Card>
  );
}

export function NotesCard({ text }: { text: string }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Note</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
      </CardContent>
    </Card>
  );
}

export function TimelineCard({ maintenance }: { maintenance: Maintenance }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cronologia</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative pl-6">
          <div className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-muted" />
          <div className="space-y-6">
            <TimelineStep icon={Clock} label="Creata" date={maintenance.createdAt} />
            {maintenance.scheduledDate && (
              <TimelineStep icon={Calendar} label="Programmata" date={maintenance.scheduledDate} />
            )}
            {maintenance.startedAt && <TimelineStep icon={Wrench} label="In corso" date={maintenance.startedAt} />}
            {maintenance.completedDate && (
              <TimelineStep icon={CheckCircle} label="Completata" date={maintenance.completedDate} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function SupplierContactCard({ supplier }: { supplier: Supplier }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Contatto Fornitore</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div>
            <p className="text-sm font-semibold">{supplier.company}</p>
            <p className="text-xs text-muted-foreground">{supplier.category}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="h-3.5 w-3.5" />
            {supplier.contact}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="h-3.5 w-3.5" />
            {supplier.phone}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-3.5 w-3.5" />
            {supplier.email}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const TRANSITIONS: Record<string, { label: string; value: string }[]> = {
  in_attesa: [
    { label: 'Programma', value: 'programmata' },
    { label: 'Avvia', value: 'in_corso' },
  ],
  programmata: [
    { label: 'Avvia', value: 'in_corso' },
    { label: 'Rimetti in attesa', value: 'in_attesa' },
  ],
  in_corso: [
    { label: 'Completa', value: 'completato' },
    { label: 'Riprogramma', value: 'programmata' },
  ],
  completato: [],
};

const STATUS_LABELS: Record<string, string> = {
  in_attesa: 'In Attesa',
  programmata: 'Programmato',
  in_corso: 'In Corso',
  completato: 'Completato',
};

export function StatusTransitionCard({
  currentStatus,
  onTransition,
}: {
  currentStatus: string;
  onTransition: (status: string) => void;
}): ReactElement {
  const actions = TRANSITIONS[currentStatus] ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowRight className="h-4 w-4" />
          Stato
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Attuale:</span>
            <StatusBadge status={currentStatus} />
          </div>
          {actions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase">Azioni disponibili</p>
              {actions.map((a) => (
                <Button
                  key={a.value}
                  variant="outline"
                  size="sm"
                  className="w-full justify-between gap-2 h-auto py-2 whitespace-normal text-left"
                  onClick={() => {
                    onTransition(a.value);
                  }}
                >
                  <span className="break-words">{a.label}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{STATUS_LABELS[a.value]}</span>
                </Button>
              ))}
            </div>
          )}
          {actions.length === 0 && <p className="text-xs text-muted-foreground">Nessuna transizione disponibile</p>}
        </div>
      </CardContent>
    </Card>
  );
}
