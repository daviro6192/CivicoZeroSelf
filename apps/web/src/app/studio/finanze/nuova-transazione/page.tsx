'use client';

import { type ReactElement, type SyntheticEvent, Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { BalanceProposalDialog } from '@/components/shared/balance-proposal-dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { BalanceSheetLineProposalDto } from '@civicozero/shared';
import { TransactionForm } from './_components';
import { uploadTransactionAttachments } from './_attachments';

interface BuildingOption {
  id: string;
  name: string;
}

interface MaintenanceOption {
  id: string;
  title: string;
  kind?: 'intervento' | 'fornitura';
}

interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number };
}

interface CreateResponse {
  transaction?: { id: string };
  warning?: string;
  duplicates?: { id: string; date: string; description: string; amount: number }[];
  balanceProposal?: BalanceSheetLineProposalDto;
}

interface FormState {
  date: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  source: string;
  buildingId: string;
  netAmount: string;
  vatRate: string;
  paymentDueDate: string;
  maintenanceId: string;
  fiscalYear: string;
}

interface TransactionFormState {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  buildings: BuildingOption[];
  maintenances: MaintenanceOption[];
  saving: boolean;
  duplicateWarning: CreateResponse | null;
  proposal: BalanceSheetLineProposalDto | null;
  clearProposal: () => void;
  handleChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  submit: (e: SyntheticEvent, forceCreate?: boolean) => Promise<void>;
  attachments: File[];
  addAttachments: (files: File[]) => void;
  removeAttachment: (index: number) => void;
}

function useBuildingsList(): BuildingOption[] {
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  useEffect(() => {
    api<PaginatedResponse<BuildingOption>>('/buildings?limit=100')
      .then((res) => {
        setBuildings(res.data);
      })
      .catch(() => {});
  }, []);
  return buildings;
}

function useMaintenancesForBuilding(buildingId: string): MaintenanceOption[] {
  const [maintenances, setMaintenances] = useState<MaintenanceOption[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setMaintenances([]);
      return;
    }
    api<PaginatedResponse<MaintenanceOption>>(`/maintenances?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setMaintenances(res.data);
      })
      .catch(() => {
        setMaintenances([]);
      });
  }, [buildingId]);
  return maintenances;
}

function buildSubmitBody(form: FormState, forceCreate: boolean): Record<string, unknown> {
  const body: Record<string, unknown> = {
    date: form.date,
    description: form.description,
    amount: Number(form.amount),
    type: form.type,
    category: form.category,
    source: form.source,
    buildingId: form.buildingId,
  };
  if (form.netAmount) {
    body.netAmount = Number(form.netAmount);
  }
  if (form.vatRate) {
    body.vatRate = Number(form.vatRate);
  }
  if (form.paymentDueDate && form.type === 'uscita') {
    body.paymentDueDate = form.paymentDueDate;
  }
  if (form.maintenanceId) {
    body.maintenanceId = form.maintenanceId;
  }
  if (form.fiscalYear) {
    body.fiscalYear = Number(form.fiscalYear);
  }
  if (forceCreate) {
    body.forceCreate = true;
  }
  return body;
}

function useAttachmentsState(): { files: File[]; add: (files: File[]) => void; remove: (i: number) => void } {
  const [files, setFiles] = useState<File[]>([]);
  const add = (added: File[]): void => {
    setFiles((prev) => [...prev, ...added]);
  };
  const remove = (index: number): void => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };
  return { files, add, remove };
}

interface TransactionFormFields {
  date: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  source: string;
  buildingId: string;
}

function validateTransactionForm(form: TransactionFormFields): string | null {
  if (!form.date) {return 'Inserisci la data della transazione';}
  if (form.description.trim().length < 2) {return 'Inserisci una descrizione';}
  if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
    {return 'Inserisci un importo valido (> 0)';}
  if (!form.type) {return 'Seleziona il tipo (entrata/uscita)';}
  if (!form.category) {return 'Seleziona una categoria';}
  if (!form.buildingId) {return 'Seleziona un immobile';}
  return null;
}

async function doCreate(body: Record<string, unknown>, files: File[], buildingId: string): Promise<CreateResponse> {
  if (files.length > 0) {
    body.attachmentIds = await uploadTransactionAttachments(files, buildingId);
  }
  return api<CreateResponse>('/transactions', { method: 'POST', body: JSON.stringify(body) });
}

function useTransactionForm(router: ReturnType<typeof useRouter>): TransactionFormState {
  const buildings = useBuildingsList();
  const params = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<CreateResponse | null>(null);
  const [proposal, setProposal] = useState<BalanceSheetLineProposalDto | null>(null);
  const attach = useAttachmentsState();
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0] ?? '',
    description: '',
    amount: '',
    type: '',
    category: '',
    source: '',
    buildingId: params.get('buildingId') ?? '',
    netAmount: '',
    vatRate: '',
    paymentDueDate: '',
    maintenanceId: params.get('maintenanceId') ?? '',
    fiscalYear: '',
  });
  const maintenances = useMaintenancesForBuilding(form.buildingId);

  function handleChange(field: string): (e: React.ChangeEvent<HTMLInputElement>) => void {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (duplicateWarning) {
        setDuplicateWarning(null);
      }
    };
  }

  async function submit(e: SyntheticEvent, forceCreate = false): Promise<void> {
    e.preventDefault();
    const error = validateTransactionForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      const res = await doCreate(buildSubmitBody(form, forceCreate), attach.files, form.buildingId);
      if (res.warning && !forceCreate) {
        setDuplicateWarning(res);
        setSaving(false);
        return;
      }
      toast.success('Transazione creata con successo');
      if (res.balanceProposal) {
        setProposal(res.balanceProposal);
      } else {
        router.push('/studio/finanze');
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('allegat')) {
        toast.error(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const clearProposal = (): void => {
    setProposal(null);
    router.push('/studio/finanze');
  };

  return {
    form,
    setForm,
    buildings,
    maintenances,
    saving,
    duplicateWarning,
    proposal,
    clearProposal,
    handleChange,
    submit,
    attachments: attach.files,
    addAttachments: attach.add,
    removeAttachment: attach.remove,
  };
}

function NuovaTransazionePageInner(): ReactElement {
  const router = useRouter();
  const {
    form,
    setForm,
    buildings,
    maintenances,
    saving,
    duplicateWarning,
    proposal,
    clearProposal,
    handleChange,
    submit,
    attachments,
    addAttachments,
    removeAttachment,
  } = useTransactionForm(router);

  return (
    <div>
      <PageHeader
        title="Nuova Transazione"
        breadcrumbs={[{ label: 'Finanze', href: '/studio/finanze' }, { label: 'Nuova Transazione' }]}
      />
      <TransactionForm
        form={form}
        buildings={buildings}
        maintenances={maintenances}
        saving={saving}
        duplicateWarning={duplicateWarning}
        handleChange={handleChange}
        setForm={setForm}
        attachments={attachments}
        onAddAttachments={addAttachments}
        onRemoveAttachment={removeAttachment}
        onSubmit={(e) => {
          void submit(e);
        }}
        onForceCreate={(e) => {
          void submit(e, true);
        }}
        onCancel={() => {
          router.push('/studio/finanze');
        }}
      />
      <BalanceProposalDialog proposals={proposal ? [proposal] : []} open={proposal !== null} onClose={clearProposal} />
    </div>
  );
}

export default function NuovaTransazionePage(): ReactElement {
  return (
    <Suspense fallback={null}>
      <NuovaTransazionePageInner />
    </Suspense>
  );
}
