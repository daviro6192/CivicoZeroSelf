'use client';

import { type ReactElement, Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { PageHeader } from '@/components/shared/page-header';
import { PlanGate } from '@/components/shared/plan-gate';
import { api } from '@/lib/api-client';
import { PrimaNotaSection } from '../_components/contabilita/prima-nota-section';
import { PianoContiSection } from '../_components/contabilita/piano-conti-section';
import { RendicontoContabileSection } from '../_components/contabilita/rendiconto-contabile-section';
import { MillesimiTable } from '../_components/contabilita/millesimi-table';
import { BancaSection } from '../_components/contabilita/banca-section';

interface BuildingOption {
  id: string;
  name: string;
  revisoreObbligatorio?: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

const SECTIONS = [
  { id: 'rendiconto', label: 'Rendiconto' },
  { id: 'prima-nota', label: 'Scritture' },
  { id: 'banca', label: 'Estratti conto' },
  { id: 'piano-conti', label: 'Piano dei conti' },
  { id: 'millesimi', label: 'Millesimi' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

function useBuildings(): BuildingOption[] {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const load = useCallback(async () => {
    try {
      const res = await api<PaginatedResponse<BuildingOption>>('/buildings?limit=100');
      setBuildings(res.data);
    } catch {}
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return buildings;
}

function RevisoreBody({ buildingId, section }: { buildingId: string; section: SectionId }): ReactElement {
  return (
    <>
      {section === 'rendiconto' && <RendicontoContabileSection buildingId={buildingId} />}
      {section === 'prima-nota' && <PrimaNotaSection buildingId={buildingId} readOnly />}
      {section === 'banca' && <BancaSection buildingId={buildingId} readOnly />}
      {section === 'piano-conti' && <PianoContiSection buildingId={buildingId} readOnly />}
      {section === 'millesimi' && <MillesimiTable buildingId={buildingId} />}
    </>
  );
}

function RevisorePageInner(): ReactElement {
  const searchParams = useSearchParams();
  const urlBuildingId = searchParams.get('buildingId') ?? '';
  const buildings = useBuildings();
  const [selectedBuilding, setSelectedBuilding] = useState(urlBuildingId);
  const [section, setSection] = useState<SectionId>('rendiconto');
  const building = buildings.find((b) => b.id === selectedBuilding);

  useEffect(() => {
    if (!selectedBuilding && buildings.length > 0) {
      setSelectedBuilding(buildings[0]?.id ?? '');
    }
  }, [buildings, selectedBuilding]);

  return (
    <PlanGate feature="la gestione finanziaria" module="moduleFinance">
      <div>
        <PageHeader
          title="Vista revisore"
          description="Accesso in sola lettura a scritture, rendiconto e corrispondenza millesimale"
          breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Vista revisore' }]}
        />
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            <Eye className="mr-1 h-3 w-3" />
            Sola lettura
          </Badge>
          {building?.revisoreObbligatorio && <Badge variant="destructive">Revisore obbligatorio</Badge>}
        </div>
        <div className="mb-6 max-w-xs">
          <ComboSelect
            label="Condominio"
            value={selectedBuilding}
            onChange={setSelectedBuilding}
            options={buildings.map((b) => ({ value: b.id, label: b.name }))}
            searchable
            placeholder="Seleziona immobile"
          />
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={section === s.id ? 'default' : 'outline'}
              onClick={() => {
                setSection(s.id);
              }}
            >
              {s.label}
            </Button>
          ))}
        </div>
        {selectedBuilding && <RevisoreBody buildingId={selectedBuilding} section={section} />}
      </div>
    </PlanGate>
  );
}

export default function RevisorePage(): ReactElement {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <RevisorePageInner />
    </Suspense>
  );
}
