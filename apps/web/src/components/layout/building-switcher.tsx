'use client';

import { type ReactElement } from 'react';
import { Building2, Check, ChevronsUpDown } from 'lucide-react';
import type { MyBuildingDto } from '@civicozero/shared';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useCurrentBuilding } from '@/context/current-building-context';

interface BuildingSwitcherProps {
  variant?: 'sidebar' | 'header';
}

const SIDEBAR_TRIGGER_CLS =
  'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left hover:bg-muted transition-colors';
const HEADER_TRIGGER_CLS =
  'flex max-w-[9rem] items-center gap-1.5 rounded-full border bg-background px-2.5 py-1.5 ' +
  'hover:bg-muted transition-colors sm:max-w-xs';

function TriggerContent({ current, isSidebar }: { current: MyBuildingDto; isSidebar: boolean }): ReactElement {
  if (isSidebar) {
    return (
      <>
        <Building2 className="h-5 w-5 flex-shrink-0 text-primary" />
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-semibold">{current.buildingName}</span>
          <span className="truncate text-[11px] text-muted-foreground">{current.studioName}</span>
        </div>
        <ChevronsUpDown className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
      </>
    );
  }
  return (
    <>
      <Building2 className="h-4 w-4 flex-shrink-0 text-primary" />
      <span className="truncate text-xs font-medium sm:text-sm">{current.buildingName}</span>
      <ChevronsUpDown className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
    </>
  );
}

function BuildingList({
  buildings,
  currentId,
  onSelect,
}: {
  buildings: MyBuildingDto[];
  currentId: string | null;
  onSelect: (id: string) => void;
}): ReactElement {
  return (
    <>
      {buildings.map((b) => (
        <DropdownMenuItem
          key={b.buildingId}
          onSelect={() => {
            onSelect(b.buildingId);
          }}
          className="flex items-start gap-2 py-2"
        >
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{b.buildingName}</span>
            <span className="truncate text-xs text-muted-foreground">{b.studioName}</span>
          </div>
          {b.buildingId === currentId && <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />}
        </DropdownMenuItem>
      ))}
    </>
  );
}

export function BuildingSwitcher({ variant = 'sidebar' }: BuildingSwitcherProps): ReactElement | null {
  const { buildings, currentId, switchBuilding } = useCurrentBuilding();
  if (buildings.length <= 1) {
    return null;
  }
  const current = buildings.find((b) => b.buildingId === currentId) ?? buildings[0];
  if (!current) {
    return null;
  }
  const isSidebar = variant === 'sidebar';

  return (
    <div className={cn(isSidebar && 'border-b px-2 py-3')}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={isSidebar ? SIDEBAR_TRIGGER_CLS : HEADER_TRIGGER_CLS}>
            <TriggerContent current={current} isSidebar={isSidebar} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={isSidebar ? 'start' : 'end'} className="w-64">
          <BuildingList buildings={buildings} currentId={currentId} onSelect={switchBuilding} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
