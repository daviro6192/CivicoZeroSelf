'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { useBuildingOptions } from '@/hooks/use-building-options';
import { api } from '@/lib/api-client';
import { type SupplierLookup } from './_lib';
import { useImport } from './_state';
import { SettingsCard, UploadCard, PreviewCard, ResultCard, ImportFooter } from './_views';

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface SupplierRow {
  id: string;
  company: string;
}

function useSuppliers(buildingId: string): SupplierLookup[] {
  const [suppliers, setSuppliers] = useState<SupplierLookup[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setSuppliers([]);
      return;
    }
    api<PaginatedResponse<SupplierRow>>(`/suppliers?buildingId=${buildingId}&limit=200`)
      .then((res) => {
        setSuppliers(res.data.map((s) => ({ id: s.id, name: s.company })));
      })
      .catch(() => {
        setSuppliers([]);
      });
  }, [buildingId]);
  return suppliers;
}

export default function BalanceSheetImportPage(): ReactElement {
  const router = useRouter();
  const buildings = useBuildingOptions();
  const breadcrumbs = [{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Importa bilancio' }];

  const [buildingId, setBuildingId] = useState('');
  const suppliers = useSuppliers(buildingId);
  const { state, setBuildingId: setStateBuilding, setYear, setType, loadFile, submit, reset } = useImport(suppliers);

  useEffect(() => {
    setStateBuilding(buildingId);
  }, [buildingId, setStateBuilding]);

  if (state.result) {
    return (
      <div>
        <PageHeader title="Importa bilancio" breadcrumbs={breadcrumbs} />
        <div className="max-w-2xl mx-auto">
          <ResultCard result={state.result} onReset={reset} />
        </div>
      </div>
    );
  }
  return (
    <div>
      <PageHeader title="Importa bilancio" breadcrumbs={breadcrumbs} />
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
        <SettingsCard
          buildingId={buildingId}
          onBuildingChange={setBuildingId}
          year={state.year}
          onYearChange={setYear}
          type={state.type}
          onTypeChange={setType}
          buildings={buildings}
        />
        <UploadCard
          onFileChange={(f) => {
            void loadFile(f);
          }}
        />
        {state.rows.length > 0 && <PreviewCard rows={state.rows} />}
        <ImportFooter
          state={state}
          onCancel={() => {
            router.push('/studio/finanze');
          }}
          onSubmit={() => {
            void submit();
          }}
        />
      </div>
    </div>
  );
}
