'use client';

import { type ReactElement, useState } from 'react';
import {
  MapPin,
  CreditCard,
  Calendar,
  Layers,
  ArrowUpDown,
  Flame,
  Users,
  Wrench,
  MessageSquare,
  AlertTriangle,
  Euro,
  Wallet,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';
interface TicketItem {
  id: string;
  title: string;
  category: string;
  status: 'aperto' | 'in_lavorazione' | 'risolto' | 'completato';
}

interface MaintenanceItem {
  id: string;
  title: string;
  status: 'in_attesa' | 'programmata' | 'in_corso' | 'completato';
}

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

export interface BuildingData {
  id: string;
  name: string;
  address: string;
  city?: string;
  cap?: string;
  province?: string | null;
  country?: string;
  cf?: string;
  iban?: string;
  yearBuilt?: number;
  floors?: number;
  elevator?: boolean;
  heating?: string;
  balance: number;
  delinquencyTotal: number;
}

interface OverviewProps {
  building: BuildingData;
  bUnits: { id: string; floor: number; number: string; type: string; sqm: number; millesimi: number }[];
  bCond: { id: string; firstName: string; lastName: string }[];
  openTk: TicketItem[];
  actMa: MaintenanceItem[];
  onNavigate: (path: string) => void;
  onTabChange?: (tab: string) => void;
}

export function OverviewTab(props: OverviewProps): ReactElement {
  const { building, bUnits, bCond, openTk, actMa, onNavigate, onTabChange } = props;
  return (
    <div className="space-y-6">
      <OverviewStats
        building={building}
        bUnits={bUnits}
        bCond={bCond}
        openTk={openTk}
        actMa={actMa}
        onTabChange={onTabChange}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnagraficaCard building={building} />
        <RecentActivityCard buildingId={building.id} openTk={openTk} actMa={actMa} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function OverviewStats({
  building,
  bUnits,
  bCond,
  openTk,
  actMa,
  onTabChange,
}: {
  building: BuildingData;
  bUnits: { id: string; floor: number; number: string; type: string; sqm: number; millesimi: number }[];
  bCond: { id: string; firstName: string; lastName: string }[];
  openTk: TicketItem[];
  actMa: MaintenanceItem[];
  onTabChange?: (tab: string) => void;
}): ReactElement {
  function go(tab: string): (() => void) | undefined {
    if (!onTabChange) {
      return undefined;
    }
    return (): void => {
      onTabChange(tab);
    };
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <MiniStat icon={Layers} label="Unità" value={bUnits.length} onClick={go('unita')} />
      <MiniStat icon={Users} label="Condomini" value={bCond.length} onClick={go('condomini')} />
      <MiniStat icon={Wallet} label="Saldo" value={fmt(building.balance)} onClick={go('finanze')} />
      <MiniStat
        icon={AlertTriangle}
        label="Morosità"
        value={fmt(building.delinquencyTotal)}
        alert={building.delinquencyTotal > 0}
        onClick={go('finanze')}
      />
      <MiniStat
        icon={MessageSquare}
        label="Ticket"
        value={openTk.length}
        alert={openTk.length > 0}
        onClick={go('ticket')}
      />
      <MiniStat icon={Wrench} label="Interventi" value={actMa.length} onClick={go('manutenzioni')} />
    </div>
  );
}

function AnagraficaCard({ building }: { building: BuildingData }): ReactElement {
  const heatingLabel = building.heating === 'centralizzato' ? 'Centralizzato' : 'Autonomo';
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Anagrafica</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2.5">
          <InfoRow icon={MapPin} label="Indirizzo" value={building.address} />
          <InfoRow
            icon={MapPin}
            label="Località"
            value={[building.cap, building.city, building.province ? `(${building.province})` : null, building.country]
              .filter(Boolean)
              .join(' ')}
          />
          <MaskedInfoRow icon={CreditCard} label="CF" value={building.cf ?? ''} />
          <MaskedInfoRow icon={Euro} label="IBAN" value={building.iban ?? ''} />
          <InfoRow icon={Calendar} label="Anno" value={building.yearBuilt ? String(building.yearBuilt) : '-'} />
          <InfoRow icon={Layers} label="Piani" value={String(building.floors)} />
          <InfoRow icon={ArrowUpDown} label="Ascensore" value={building.elevator ? 'Sì' : 'No'} />
          <InfoRow
            icon={Flame}
            label={
              <>
                <span className="sm:hidden">Risc.</span>
                <span className="hidden sm:inline">Riscaldamento</span>
              </>
            }
            value={heatingLabel}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivityCard({
  buildingId,
  openTk,
  actMa,
  onNavigate,
}: {
  buildingId: string;
  openTk: TicketItem[];
  actMa: MaintenanceItem[];
  onNavigate: (path: string) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Attività Recente</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {openTk.slice(0, 3).map((t) => (
            <TicketRow key={t.id} buildingId={buildingId} ticket={t} onNavigate={onNavigate} />
          ))}
          {openTk.length === 0 && actMa.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-3">Nessuna attività</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TicketRow({
  buildingId,
  ticket,
  onNavigate,
}: {
  buildingId: string;
  ticket: TicketItem;
  onNavigate: (path: string) => void;
}): ReactElement {
  return (
    <div
      className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
      onClick={() => {
        onNavigate(`/studio/ticket/${ticket.id}?fromBuilding=${buildingId}`);
      }}
    >
      <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center flex-shrink-0">
        <MessageSquare className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{ticket.title}</p>
        <p className="text-xs text-muted-foreground truncate">{ticket.category}</p>
      </div>
      <StatusBadge status={ticket.status} />
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  alert,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  alert?: boolean;
  onClick?: () => void;
}): ReactElement {
  const clickable = Boolean(onClick);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!clickable}
      className={cn(
        'rounded-2xl p-3 border text-left transition-all',
        alert ? 'bg-red-50/50 border-red-100' : 'bg-background',
        clickable ? 'hover:border-primary/40 hover:shadow-sm active:scale-[0.98] cursor-pointer' : 'cursor-default',
      )}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={cn('h-3.5 w-3.5', alert ? 'text-red-500' : 'text-muted-foreground')} />
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      </div>
      <p className={cn('text-base font-bold font-mono', alert ? 'text-red-600' : '')}>{value}</p>
    </button>
  );
}

function MaskedInfoRow(props: { icon: React.ElementType; label: string; value: string }): ReactElement {
  const { icon: Icon, label, value } = props;
  const [visible, setVisible] = useState(false);
  const masked = value ? '••••••••' : '-';
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-medium font-mono text-xs">{visible ? value : masked}</span>
        {value && (
          <button
            type="button"
            onClick={() => {
              setVisible((v) => !v);
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ElementType;
  label: React.ReactNode;
  value: string;
  mono?: boolean;
}): ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
        <span className="text-sm text-muted-foreground truncate">{label}</span>
      </div>
      <span className={cn('text-sm font-medium text-right break-words', mono && 'font-mono text-xs')}>{value}</span>
    </div>
  );
}
