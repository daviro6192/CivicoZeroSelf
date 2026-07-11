'use client';

import { type ReactElement } from 'react';
import { Building2, MessageSquare, User as UserIcon, Calendar, Truck, Wrench, FileText } from 'lucide-react';
import type {
  GlobalSearchBuildingHitDto,
  GlobalSearchTicketHitDto,
  GlobalSearchCondominoHitDto,
  GlobalSearchAssemblyHitDto,
  GlobalSearchSupplierHitDto,
  GlobalSearchMaintenanceHitDto,
  GlobalSearchDocumentHitDto,
} from '@civicozero/shared';
import { cn } from '@/lib/utils';

type Navigate = (path: string) => void;

export function SearchGroup({ label, children }: { label: string; children: React.ReactNode }): ReactElement {
  return (
    <div className="border-b border-gray-100 last:border-0">
      <p className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div>{children}</div>
    </div>
  );
}

export function SearchHit({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
  onClick: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
        'hover:bg-gray-50 focus:bg-gray-50 focus:outline-none',
      )}
    >
      <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{title}</p>
        {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
      </div>
    </button>
  );
}

export function BuildingsGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchBuildingHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Immobili">
      {hits.map((b) => (
        <SearchHit
          key={b.id}
          icon={Building2}
          title={b.name}
          subtitle={[b.address, b.city].filter(Boolean).join(' · ')}
          onClick={(): void => {
            onNavigate(`/studio/immobili/${b.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function TicketsGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchTicketHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Ticket">
      {hits.map((t) => (
        <SearchHit
          key={t.id}
          icon={MessageSquare}
          title={t.title}
          subtitle={t.buildingName}
          onClick={(): void => {
            onNavigate(`/studio/ticket/${t.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function CondominiGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchCondominoHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Condomini">
      {hits.map((c) => (
        <SearchHit
          key={c.id}
          icon={UserIcon}
          title={`${c.firstName} ${c.lastName}`}
          subtitle={c.buildingName}
          onClick={(): void => {
            onNavigate(`/studio/condomini/${c.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function AssembliesGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchAssemblyHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Assemblee">
      {hits.map((a) => (
        <SearchHit
          key={a.id}
          icon={Calendar}
          title={a.title}
          subtitle={a.buildingName}
          onClick={(): void => {
            onNavigate(`/studio/assemblee/${a.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function SuppliersGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchSupplierHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Fornitori">
      {hits.map((s) => (
        <SearchHit
          key={s.id}
          icon={Truck}
          title={s.company}
          subtitle={s.contact}
          onClick={(): void => {
            onNavigate(`/studio/fornitori/${s.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function MaintenancesGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchMaintenanceHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Interventi">
      {hits.map((m) => (
        <SearchHit
          key={m.id}
          icon={Wrench}
          title={m.title}
          subtitle={m.buildingName}
          onClick={(): void => {
            onNavigate(`/studio/interventi/${m.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}

export function DocumentsGroup({
  hits,
  onNavigate,
}: {
  hits: GlobalSearchDocumentHitDto[];
  onNavigate: Navigate;
}): ReactElement | null {
  if (hits.length === 0) {
    return null;
  }
  return (
    <SearchGroup label="Documenti">
      {hits.map((d) => (
        <SearchHit
          key={d.id}
          icon={FileText}
          title={d.name}
          subtitle={d.buildingName}
          onClick={(): void => {
            onNavigate(`/studio/documenti/${d.id}`);
          }}
        />
      ))}
    </SearchGroup>
  );
}
