'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import type { BulkImportSupplierItemDto } from '@civicozero/shared';
import { PageHeader } from '@/components/shared/page-header';
import { BulkImportWizard } from '@/app/studio/_bulk-import/wizard-shared';
import type { FieldSpec } from '@/app/studio/_bulk-import/parse-xlsx';

const SPECS: FieldSpec<BulkImportSupplierItemDto>[] = [
  { key: 'company', aliases: ['company', 'ragionesociale', 'azienda'], required: true },
  { key: 'contact', aliases: ['contact', 'referente'], required: true },
  { key: 'email', aliases: ['email'], required: true },
  { key: 'phone', aliases: ['phone', 'telefono'], required: true },
  { key: 'piva', aliases: ['piva', 'partitaiva', 'vat'], required: true },
  { key: 'category', aliases: ['category', 'categoria'], required: true },
  { key: 'iban', aliases: ['iban'] },
  { key: 'address', aliases: ['address', 'indirizzo'] },
];

export default function FornitoriImportPage(): ReactElement {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Importa fornitori"
        description="Carica un file XLSX per creare in massa nuovi fornitori"
        breadcrumbs={[{ label: 'Fornitori', href: '/studio/fornitori' }, { label: 'Importa' }]}
      />
      <BulkImportWizard<BulkImportSupplierItemDto>
        title="Importa lista fornitori"
        description="Una riga per fornitore. Categoria: idraulica/elettricista/pulizie/ascensori/giardinaggio/edilizia/altro. P.IVA: 11 cifre."
        templateUrl="/bulk-import/suppliers/template"
        templateFilename="template-fornitori.xlsx"
        uploadPath="/bulk-import/suppliers"
        specs={SPECS}
        previewHeaders={['Azienda', 'Referente', 'Email', 'Telefono', 'P.IVA', 'Categoria']}
        renderPreviewRow={(item, idx) => (
          <tr key={`${item.company}-${String(idx)}`} className="border-t">
            <td className="px-3 py-1.5">{item.company}</td>
            <td className="px-3 py-1.5">{item.contact}</td>
            <td className="px-3 py-1.5">{item.email}</td>
            <td className="px-3 py-1.5">{item.phone}</td>
            <td className="px-3 py-1.5">{item.piva}</td>
            <td className="px-3 py-1.5">{item.category}</td>
          </tr>
        )}
        onDone={() => {
          setTimeout(() => {
            router.push('/studio/fornitori');
          }, 1500);
        }}
      />
    </div>
  );
}
