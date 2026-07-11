'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PrimaNotaSection } from './contabilita/prima-nota-section';
import { PianoContiSection } from './contabilita/piano-conti-section';
import { RendicontoContabileSection } from './contabilita/rendiconto-contabile-section';
import { BancaSection } from './contabilita/banca-section';
import { ConsuntivoSection } from './contabilita/consuntivo-section';
import { PreventivoSection } from './contabilita/preventivo-section';

const SECTIONS = [
  { id: 'prima-nota', label: 'Prima nota' },
  { id: 'banca', label: 'Banca' },
  { id: 'piano-conti', label: 'Piano dei conti' },
  { id: 'consuntivo', label: 'Consuntivo' },
  { id: 'preventivo', label: 'Preventivo' },
  { id: 'rendiconto', label: 'Rendiconto' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

interface ContabilitaTabProps {
  selectedBuilding: string;
  readOnly?: boolean;
}

export function ContabilitaTab({ selectedBuilding, readOnly = false }: ContabilitaTabProps): ReactElement {
  const [section, setSection] = useState<SectionId>('prima-nota');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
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
        {!readOnly && (
          <Link href={`/studio/finanze/revisore?buildingId=${selectedBuilding}`} className="ml-auto">
            <Button size="sm" variant="ghost">
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              Vista revisore
            </Button>
          </Link>
        )}
      </div>
      {section === 'prima-nota' && <PrimaNotaSection buildingId={selectedBuilding} readOnly={readOnly} />}
      {section === 'banca' && <BancaSection buildingId={selectedBuilding} readOnly={readOnly} />}
      {section === 'piano-conti' && <PianoContiSection buildingId={selectedBuilding} readOnly={readOnly} />}
      {section === 'consuntivo' && <ConsuntivoSection buildingId={selectedBuilding} />}
      {section === 'preventivo' && <PreventivoSection buildingId={selectedBuilding} readOnly={readOnly} />}
      {section === 'rendiconto' && <RendicontoContabileSection buildingId={selectedBuilding} />}
    </div>
  );
}
