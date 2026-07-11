'use client';

import { type ReactElement, use, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AuthSplitShell } from '@/components/shared/auth-split-shell';
import { api, ApiClientError } from '@/lib/api-client';
import {
  BuildingHeader,
  type BuildingInfo,
  ErrorPanel,
  LoadingPanel,
  type RequestForm,
  RequestFormFields,
  SubmitButton,
  SuccessPanel,
} from './_components';

const EMPTY_FORM: RequestForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  codiceFiscale: '',
  unitLabel: '',
  notes: '',
  ibans: [],
};

interface PageState {
  status: 'loading' | 'ready' | 'error' | 'submitted';
  building: BuildingInfo | null;
  errorMessage: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  REQUEST_ALREADY_PENDING: 'Hai già una richiesta in attesa di approvazione per questo edificio.',
  INVALID_TOKEN: "Il QR non è più valido o è scaduto. Chiedi all'amministratore di rigenerarlo.",
  RESOURCE_NOT_FOUND: 'Edificio non trovato.',
};

function validateForm(form: RequestForm): string | null {
  if (form.firstName.trim().length < 2) {
    return 'Inserisci il nome';
  }
  if (form.lastName.trim().length < 2) {
    return 'Inserisci il cognome';
  }
  if (!form.email.trim() || !form.email.includes('@')) {
    return 'Inserisci una email valida';
  }
  return null;
}

function buildPayload(form: RequestForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
  };
  if (form.phone.trim()) {
    payload.phone = form.phone.trim();
  }
  if (form.codiceFiscale.trim()) {
    payload.codiceFiscale = form.codiceFiscale.trim();
  }
  if (form.unitLabel.trim()) {
    payload.unitLabel = form.unitLabel.trim();
  }
  if (form.notes.trim()) {
    payload.notes = form.notes.trim();
  }
  const cleanedIbans = form.ibans
    .map((i) => ({ iban: i.iban.trim(), label: i.label?.trim() || undefined }))
    .filter((i) => i.iban.length > 0);
  if (cleanedIbans.length > 0) {
    payload.ibans = cleanedIbans;
  }
  return payload;
}

export default function RichiestaAccessoPage({ params }: { params: Promise<{ token: string }> }): ReactElement {
  const { token } = use(params);
  return (
    <AuthSplitShell>
      <RichiestaAccessoContent token={token} />
    </AuthSplitShell>
  );
}

function RichiestaAccessoContent({ token }: { token: string }): ReactElement {
  const [state, setState] = useState<PageState>({ status: 'loading', building: null, errorMessage: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const info: BuildingInfo = await api(`/public/buildings/access-request/${encodeURIComponent(token)}`, {
          silent: true,
        });
        if (!cancelled) {
          setState({ status: 'ready', building: info, errorMessage: '' });
        }
      } catch (err) {
        if (cancelled) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? (ERROR_MESSAGES[err.code] ?? err.message)
            : 'Errore durante la verifica del codice';
        setState({ status: 'error', building: null, errorMessage: message });
      }
    }
    void load();
    return (): void => {
      cancelled = true;
    };
  }, [token]);

  function updateForm<K extends keyof RequestForm>(key: K, value: RequestForm[K]): void {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const error = validateForm(form);
    if (error) {
      toast.error(error);
      return;
    }
    setSubmitting(true);
    try {
      await api(`/public/buildings/access-request/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: JSON.stringify(buildPayload(form)),
        silent: true,
      });
      setState((prev) => ({ ...prev, status: 'submitted' }));
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? (ERROR_MESSAGES[err.code] ?? err.message)
          : "Errore durante l'invio della richiesta";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (state.status === 'loading') {
    return <LoadingPanel />;
  }
  if (state.status === 'error') {
    return <ErrorPanel message={state.errorMessage} />;
  }
  if (state.status === 'submitted' && state.building) {
    return <SuccessPanel buildingName={state.building.name} />;
  }
  if (state.status === 'ready' && state.building) {
    return (
      <RequestFormView
        building={state.building}
        form={form}
        onChange={updateForm}
        onSubmit={handleSubmit}
        submitting={submitting}
      />
    );
  }
  return <LoadingPanel />;
}

function RequestFormView({
  building,
  form,
  onChange,
  onSubmit,
  submitting,
}: {
  building: BuildingInfo;
  form: RequestForm;
  onChange: <K extends keyof RequestForm>(key: K, value: RequestForm[K]) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => Promise<void>;
  submitting: boolean;
}): ReactElement {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Richiedi accesso</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Compila i tuoi dati per richiedere l&apos;accesso al pannello condomino.
        </p>
      </div>
      <BuildingHeader info={building} />
      <form
        noValidate
        onSubmit={(e) => {
          void onSubmit(e);
        }}
      >
        <RequestFormFields form={form} onChange={onChange} disabled={submitting} />
        <SubmitButton disabled={submitting} submitting={submitting} />
        <p className="text-xs text-muted-foreground mt-4 text-center">
          La richiesta sarà inviata all&apos;amministratore. Riceverai una email se approvata.
        </p>
      </form>
    </>
  );
}
