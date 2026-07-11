'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import type { BulkImportBuildingItemDto } from '@civicozero/shared';
import { PageHeader } from '@/components/shared/page-header';
import { BulkImportWizard } from '@/app/studio/_bulk-import/wizard-shared';
import type { FieldSpec } from '@/app/studio/_bulk-import/parse-xlsx';

const SPECS: FieldSpec<BulkImportBuildingItemDto>[] = [
  { key: 'name', aliases: ['name', 'nome'], required: true },
  { key: 'address', aliases: ['address', 'indirizzo'], required: true },
  { key: 'city', aliases: ['city', 'citta', 'città'], required: true },
  { key: 'cap', aliases: ['cap', 'zip'], required: true },
  { key: 'province', aliases: ['province', 'provincia'] },
  { key: 'country', aliases: ['country', 'paese'] },
  { key: 'cf', aliases: ['cf', 'codice fiscale'] },
  { key: 'iban', aliases: ['iban'] },
  { key: 'floors', aliases: ['floors', 'piani'], type: 'number', required: true },
  { key: 'unitsCount', aliases: ['unitscount', 'unita', 'unità', 'units'], type: 'number', required: true },
  { key: 'elevator', aliases: ['elevator', 'ascensore'], type: 'boolean', required: true },
  { key: 'heating', aliases: ['heating', 'riscaldamento'], required: true },
  { key: 'yearBuilt', aliases: ['yearbuilt', 'anno', 'annocostruzione'], type: 'number' },
];

export default function ImmobiliImportPage(): ReactElement {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Importa immobili"
        description="Carica un file XLSX per creare in massa nuovi immobili"
        breadcrumbs={[{ label: 'Immobili', href: '/studio/immobili' }, { label: 'Importa' }]}
      />
      <BulkImportWizard<BulkImportBuildingItemDto>
        title="Importa lista immobili"
        description="Una riga per immobile. CAP a 5 cifre, riscaldamento: centralizzato/autonomo, ascensore: true/false."
        templateUrl="/bulk-import/buildings/template"
        templateFilename="template-immobili.xlsx"
        uploadPath="/bulk-import/buildings"
        specs={SPECS}
        previewHeaders={['Nome', 'Indirizzo', 'CAP', 'Piani', 'Unità', 'Riscaldamento']}
        renderPreviewRow={(item, idx) => (
          <tr key={`${item.name}-${String(idx)}`} className="border-t">
            <td className="px-3 py-1.5">{item.name}</td>
            <td className="px-3 py-1.5">{item.address}</td>
            <td className="px-3 py-1.5">{item.cap}</td>
            <td className="px-3 py-1.5">{item.floors}</td>
            <td className="px-3 py-1.5">{item.unitsCount}</td>
            <td className="px-3 py-1.5">{item.heating}</td>
          </tr>
        )}
        onDone={() => {
          setTimeout(() => {
            router.push('/studio/immobili');
          }, 1500);
        }}
      />
    </div>
  );
}
