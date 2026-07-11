'use client';

import { type ReactElement, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CuSection } from './fiscale/cu-section';
import { Modello770Section } from './fiscale/modello770-section';
import { QuadroAcSection } from './fiscale/quadro-ac-section';
import { DetrazioniSection } from './fiscale/detrazioni-section';
import { ImuSection } from './fiscale/imu-section';
import { RedditiSection } from './fiscale/redditi-section';

const SECTIONS = [
  { id: 'cu', label: 'Certificazione Unica' },
  { id: '770', label: 'Modello 770' },
  { id: 'quadro-ac', label: 'Quadro AC' },
  { id: 'detrazioni', label: 'Detrazioni' },
  { id: 'imu', label: 'IMU' },
  { id: 'redditi', label: 'Redditi' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export function FiscaleTab({ selectedBuilding }: { selectedBuilding: string }): ReactElement {
  const [section, setSection] = useState<SectionId>('cu');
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
      </div>
      {section === 'cu' && <CuSection buildingId={selectedBuilding} />}
      {section === '770' && <Modello770Section buildingId={selectedBuilding} />}
      {section === 'quadro-ac' && <QuadroAcSection />}
      {section === 'detrazioni' && <DetrazioniSection buildingId={selectedBuilding} />}
      {section === 'imu' && <ImuSection buildingId={selectedBuilding} />}
      {section === 'redditi' && <RedditiSection buildingId={selectedBuilding} />}
    </div>
  );
}
