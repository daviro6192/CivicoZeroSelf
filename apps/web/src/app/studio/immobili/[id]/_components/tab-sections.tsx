'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Plus, Download, MoreVertical, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { BulkImportLink } from '@/components/shared/bulk-import-link';
import { apiDownload } from '@/lib/api-client';
import { CondominiTab, UnitaTab } from './building-list-tabs';
import { UnitsImportDialog } from './units-import-dialog';
import { type UnitsListResponse } from '../types';

interface DelinquencyMarker {
  condominoId: string;
}

interface CondominiSectionProps {
  buildingId: string;
  bDel: DelinquencyMarker[];
  onNavigate: (path: string) => void;
}

export function CondominiSection({ buildingId, bDel, onNavigate }: CondominiSectionProps): ReactElement {
  const newCondominoHref = `/studio/condomini/nuovo?buildingId=${buildingId}`;
  const importHref = `/studio/condomini/import?buildingId=${buildingId}`;
  const exportPdf = (): void => {
    void apiDownload(`/condomini/export/registro/${buildingId}`, 'registro-anagrafe.pdf').catch(() => {});
  };
  const actions = (
    <>
      <div className="hidden sm:flex items-center gap-2">
        <BulkImportLink label="Importa file" buildingId={buildingId} />
        <Button variant="outline" onClick={exportPdf}>
          <Download className="h-4 w-4 mr-2" />
          Esporta PDF
        </Button>
        <Link href={newCondominoHref}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nuovo Condomino
          </Button>
        </Link>
      </div>
      <div className="sm:hidden flex items-center gap-2 shrink-0 self-start">
        <Link href={newCondominoHref} className="shrink-0">
          <Button size="icon" aria-label="Nuovo Condomino" className="shrink-0 w-9">
            <Plus className="h-4 w-4" />
          </Button>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Altre azioni" className="shrink-0 w-9">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={importHref}>
                <Upload className="h-4 w-4 mr-2" />
                Importa file
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={exportPdf}>
              <Download className="h-4 w-4 mr-2" />
              Esporta PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
  return <CondominiTab buildingId={buildingId} bDel={bDel} onNavigate={onNavigate} actions={actions} />;
}

interface UnitaSectionProps {
  buildingId: string;
  unitsData: UnitsListResponse | null;
  onNavigate: (path: string) => void;
  onImported: () => void;
}

function UnitaActions({ buildingId, onImport }: { buildingId: string; onImport: () => void }): ReactElement {
  const newUnitHref = `/studio/immobili/${buildingId}/unita/nuova`;
  return (
    <>
      <div className="hidden sm:flex items-center gap-2">
        <Button variant="outline" onClick={onImport}>
          <Upload className="h-4 w-4 mr-2" />
          Importa file
        </Button>
        <Link href={newUnitHref}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nuova Unità
          </Button>
        </Link>
      </div>
      <div className="sm:hidden flex items-center gap-2 shrink-0 self-start">
        <Link href={newUnitHref} className="shrink-0">
          <Button size="icon" aria-label="Nuova Unità" className="shrink-0 w-9">
            <Plus className="h-4 w-4" />
          </Button>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Altre azioni" className="shrink-0 w-9">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onImport}>
              <Upload className="h-4 w-4 mr-2" />
              Importa file
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

export function UnitaSection({ buildingId, unitsData, onNavigate, onImported }: UnitaSectionProps): ReactElement {
  const [importOpen, setImportOpen] = useState(false);
  const actions = (
    <UnitaActions
      buildingId={buildingId}
      onImport={() => {
        setImportOpen(true);
      }}
    />
  );
  return (
    <>
      <UnitaTab buildingId={buildingId} unitsData={unitsData} onNavigate={onNavigate} actions={actions} />
      <UnitsImportDialog
        buildingId={buildingId}
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={onImported}
      />
    </>
  );
}
