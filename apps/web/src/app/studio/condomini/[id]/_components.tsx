import { type ReactElement } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  AlertTriangle,
  MessageSquare,
  Calendar,
  ChevronRight,
  Wrench,
  Euro,
  Send,
  Mail,
  Phone,
  Building2,
  Home,
  AtSign,
  FileText,
  Layers,
  Star,
} from 'lucide-react';
import type { CondominoUnitDto } from '@civicozero/shared/dto/condomini';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';
import { UNIT_TYPE_LABELS, CONDOMINO_ROLE_LABELS, labelFor } from '@/lib/enum-labels';

interface IbanEntry {
  id: string;
  iban: string;
  label?: string | null;
}

interface CondominoInfoCardProps {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  millesimi: number;
  buildingName: string;
  unitFloor?: number;
  unitNumber?: string;
  unitType?: string;
  unitTitolo?: string;
  unitIsMain?: boolean;
  isDelinquent: boolean;
  sharingMethod?: 'email' | 'cartaceo';
  ibans?: IbanEntry[];
}

function maskIban(iban: string): string {
  if (iban.length <= 8) {
    return iban;
  }
  return `${iban.slice(0, 4)} **** ${iban.slice(-4)}`;
}

function IbanList({ ibans }: { ibans: IbanEntry[] }): ReactElement {
  if (ibans.length === 0) {
    return <p className="text-xs text-muted-foreground">Nessun IBAN registrato</p>;
  }
  return (
    <ul className="space-y-1">
      {ibans.map((b) => (
        <li key={b.id} className="flex items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground">{b.label ?? 'IBAN'}:</span>
          <span className="font-mono">{maskIban(b.iban)}</span>
        </li>
      ))}
    </ul>
  );
}

function PrimaryUnitBadges({
  unitType,
  unitTitolo,
  unitIsMain,
}: {
  unitType?: string;
  unitTitolo?: string;
  unitIsMain?: boolean;
}): ReactElement {
  return (
    <>
      {unitType && <Badge variant="outline">{labelFor(UNIT_TYPE_LABELS, unitType)}</Badge>}
      {unitTitolo && <Badge variant="outline">{labelFor(CONDOMINO_ROLE_LABELS, unitTitolo)}</Badge>}
      {unitTitolo && unitIsMain && (
        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
          <Star className="h-3 w-3 mr-1" />
          {mainBadgeLabel(unitTitolo)}
        </Badge>
      )}
    </>
  );
}

export function CondominoInfoCard({
  firstName,
  lastName,
  email,
  phone,
  millesimi,
  buildingName,
  unitFloor,
  unitNumber,
  unitType,
  unitTitolo,
  unitIsMain,
  isDelinquent,
  sharingMethod,
  ibans,
}: CondominoInfoCardProps): ReactElement {
  const fullName = `${firstName} ${lastName}`;
  return (
    <Card className="lg:col-span-2">
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
          <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary shrink-0">
            {firstName[0]}
            {lastName[0]}
          </div>
          <div className="flex-1 min-w-0 w-full">
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <h2 className="text-lg font-bold break-words">{fullName}</h2>
              {isDelinquent && <Badge variant="destructive">Moroso</Badge>}
            </div>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4">
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 min-w-0 justify-center sm:justify-start">
                <Mail className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{email}</span>
              </p>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 min-w-0 justify-center sm:justify-start">
                <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{phone}</span>
              </p>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 min-w-0 justify-center sm:justify-start">
                <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{buildingName}</span>
              </p>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 min-w-0 justify-center sm:justify-start">
                <Home className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">
                  {unitFloor !== undefined && unitNumber ? `Piano ${String(unitFloor)}, ${unitNumber}` : '-'}
                </span>
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <Badge variant="secondary" className="gap-1">
                <span className="font-mono">{millesimi}</span>
                <span>millesimi</span>
              </Badge>
              <PrimaryUnitBadges unitType={unitType} unitTitolo={unitTitolo} unitIsMain={unitIsMain} />
              {sharingMethod && (
                <Badge variant="outline" className="inline-flex items-center gap-1">
                  {sharingMethod === 'email' ? (
                    <AtSign className="h-3 w-3" aria-hidden />
                  ) : (
                    <FileText className="h-3 w-3" aria-hidden />
                  )}
                  Convocazione: {sharingMethod === 'email' ? 'email' : 'cartaceo'}
                </Badge>
              )}
            </div>
            {ibans && (
              <div className="mt-3 pt-3 border-t">
                <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium mb-1.5 flex items-center gap-1.5">
                  <CreditCard className="h-3 w-3" />
                  IBAN
                </p>
                <IbanList ibans={ibans} />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface PaymentSummaryProps {
  totalPaid: number;
  totalUnpaid: number;
}

export function PaymentSummaryCards({ totalPaid, totalUnpaid }: PaymentSummaryProps): ReactElement {
  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Euro className="h-4 w-4" />
            </div>
            <span className="text-xs font-medium text-muted-foreground uppercase">Pagato</span>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600">{fmt(totalPaid)}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div
              className={cn(
                'h-9 w-9 rounded-xl flex items-center justify-center',
                totalUnpaid > 0 ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-600',
              )}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <span className="text-xs font-medium text-muted-foreground uppercase">Da pagare</span>
          </div>
          <p className={cn('text-xl font-bold font-mono', totalUnpaid > 0 ? 'text-red-500' : 'text-emerald-600')}>
            {fmt(totalUnpaid)}
          </p>
        </CardContent>
      </Card>
    </>
  );
}

interface DelinquencyCardProps {
  totalOwed: number;
  monthsOverdue: number;
  notificationsSent: number;
  status: string;
}

export function DelinquencyCard({
  totalOwed,
  monthsOverdue,
  notificationsSent,
  status,
}: DelinquencyCardProps): ReactElement {
  return (
    <Card className="border-red-200 bg-red-50/40 mb-6">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-700">
                Morosità: {fmt(totalOwed)} - {monthsOverdue} mesi di ritardo
              </p>
              <p className="text-xs text-red-500 mt-0.5">Solleciti inviati: {notificationsSent}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={status} />
            <Button size="sm" variant="destructive">
              <Send className="h-3.5 w-3.5 mr-2" />
              Sollecita
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// etichetta del badge principale in base al gruppo del titolo (proprietari / affittuari)
function mainBadgeLabel(titolo: string): string {
  return titolo === 'affittuario' || titolo === 'comodatario' ? 'Affittuario principale' : 'Proprietario principale';
}

const OWNER_TITOLI = ['proprietario', 'comproprietario'];

// the millesimi of a unit belong to its main owner; co-owners hold nothing
export function holdsUnit(u: { titolo: string; isMain?: boolean }): boolean {
  return OWNER_TITOLI.includes(u.titolo) && u.isMain === true;
}

export function sumOwnedMillesimi(units: CondominoUnitDto[]): number {
  return units.filter(holdsUnit).reduce((sum, u) => sum + u.millesimi, 0);
}

export function OtherUnitsCard({ units }: { units: CondominoUnitDto[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          Unità collegate
          <Badge variant="outline" className="ml-2">
            {units.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Numero</TableHead>
                <TableHead>Piano</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Titolo</TableHead>
                <TableHead className="text-right">Millesimi</TableHead>
                <TableHead className="text-right">Superficie</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((u) => (
                <TableRow key={u.unitId}>
                  <TableCell className="font-medium">{u.unitNumber}</TableCell>
                  <TableCell>{u.floor}</TableCell>
                  <TableCell>{labelFor(UNIT_TYPE_LABELS, u.type)}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1.5">
                      {labelFor(CONDOMINO_ROLE_LABELS, u.titolo)}
                      {u.isMain && (
                        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Star className="h-3 w-3 mr-1" />
                          {mainBadgeLabel(u.titolo)}
                        </Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {holdsUnit(u) ? u.millesimi : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">{u.sqm} mq</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <ul className="md:hidden divide-y">
          {units.map((u) => (
            <li key={u.unitId} className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    Unità {u.unitNumber} - Piano {u.floor}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <Badge variant="outline">{labelFor(UNIT_TYPE_LABELS, u.type)}</Badge>
                    <Badge variant="outline">{labelFor(CONDOMINO_ROLE_LABELS, u.titolo)}</Badge>
                    {u.isMain && (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                        <Star className="h-3 w-3 mr-1" />
                        {mainBadgeLabel(u.titolo)}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-semibold">
                    {holdsUnit(u) ? u.millesimi : <span className="font-normal text-muted-foreground">—</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">millesimi</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

interface Rate {
  id: string;
  quarter: string;
  year: number;
  amount: number;
  dueDate: string;
  status: string;
}

export function RatesTable({ rates }: { rates: Rate[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            Rate Condominiali
          </CardTitle>
          <Badge variant="outline">
            {rates.filter((r) => r.status === 'paid').length}/{rates.length} pagate
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {rates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nessuna rata registrata</p>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Periodo</TableHead>
                    <TableHead className="text-right">Importo</TableHead>
                    <TableHead>Scadenza</TableHead>
                    <TableHead>Stato</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rates.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">
                        {r.quarter} {r.year}
                      </TableCell>
                      <TableCell className="text-right font-mono">{fmt(r.amount)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(r.dueDate).toLocaleDateString('it-IT')}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={{ paid: 'pagata', due_soon: 'in_scadenza' }[r.status] ?? 'non_pagata'} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="md:hidden divide-y">
              {rates.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {r.quarter} {r.year}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Scade il {new Date(r.dueDate).toLocaleDateString('it-IT')}
                    </p>
                    <div className="mt-2">
                      <StatusBadge status={{ paid: 'pagata', due_soon: 'in_scadenza' }[r.status] ?? 'non_pagata'} />
                    </div>
                  </div>
                  <p className="font-mono font-semibold text-sm flex-shrink-0">{fmt(r.amount)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface Ticket {
  id: string;
  title: string;
  category: string;
  status: string;
}

export function TicketList({ tickets }: { tickets: Ticket[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          Ticket
        </CardTitle>
      </CardHeader>
      <CardContent>
        {tickets.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">Nessun ticket</p>
        ) : (
          <div className="space-y-2">
            {tickets.map((t) => (
              <Link
                key={t.id}
                href={`/studio/ticket/${t.id}`}
                className="flex items-center justify-between p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.category}</p>
                </div>
                <StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface Assembly {
  id: string;
  title: string;
  status: string;
  date: string;
}

export function AssemblyList({ assemblies }: { assemblies: Assembly[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          Assemblee
        </CardTitle>
      </CardHeader>
      <CardContent>
        {assemblies.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessuna assemblea</p>
        ) : (
          <div className="space-y-3">
            {assemblies.map((a) => (
              <Link
                key={a.id}
                href={`/studio/assemblee/${a.id}`}
                className="block p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium truncate flex-1">{a.title}</p>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  <span className="text-xs text-muted-foreground">
                    {a.date && new Date(a.date).toLocaleDateString('it-IT')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface Maintenance {
  id: string;
  title: string;
  status: string;
  supplierName?: string;
}

export function MaintenanceList({ maintenances }: { maintenances: Maintenance[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Wrench className="h-4 w-4 text-amber-500" />
          Interventi
        </CardTitle>
      </CardHeader>
      <CardContent>
        {maintenances.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nessun intervento</p>
        ) : (
          <div className="space-y-3">
            {maintenances.slice(0, 4).map((m) => (
              <Link
                key={m.id}
                href={`/studio/interventi/${m.id}`}
                className="block p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium truncate flex-1">{m.title}</p>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={m.status} />
                  <span className="text-xs text-muted-foreground">{m.supplierName ?? '-'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
