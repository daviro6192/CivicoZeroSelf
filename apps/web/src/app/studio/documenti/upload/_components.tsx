'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS } from '@civicozero/shared/types/enums';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { DatePicker } from '@/components/ui/date-picker';
import { FormField } from '@/components/ui/form-field';
import { api } from '@/lib/api-client';
import { DOCUMENT_NAME_MAX, DOCUMENT_NOTES_MAX } from '@/lib/validators';

export interface FormState {
  file: File | null;
  name: string;
  category: string;
  buildingId: string;
  notes: string;
  condominoId: string;
  expirationDate: string;
  reminderAdvanceDays: string;
  recurrenceMonths: string;
}

type CondominoOpt = { id: string; firstName: string; lastName: string };

type UpdateState = <K extends keyof FormState>(key: K, value: FormState[K]) => void;

export function useCondominiByBuilding(buildingId: string): CondominoOpt[] {
  const [items, setItems] = useState<CondominoOpt[]>([]);
  useEffect(() => {
    if (!buildingId) {
      setItems([]);
      return;
    }
    void api<{ data: CondominoOpt[] }>(`/condomini?buildingId=${buildingId}&limit=100`)
      .then((res) => {
        setItems(res.data);
      })
      .catch(() => {
        setItems([]);
      });
  }, [buildingId]);
  return items;
}

// Expiry + reminder inputs, only shown for the RAS "sicurezza" category.
function SecurityFields({ state, updateState }: { state: FormState; updateState: UpdateState }): ReactElement {
  return (
    <>
      <FormField label="Data di scadenza">
        <DatePicker
          id="doc-expiration"
          value={state.expirationDate}
          onChange={(v) => {
            updateState('expirationDate', v);
          }}
        />
      </FormField>
      <TextField
        label="Avvisami (giorni prima della scadenza)"
        type="number"
        id="doc-reminder-days"
        value={state.reminderAdvanceDays}
        placeholder="Es. 30"
        onChange={(e) => {
          updateState('reminderAdvanceDays', e.target.value);
        }}
      />
      <TextField
        label="Ripeti l'avviso ogni (mesi, vuoto = nessuna ripetizione)"
        type="number"
        id="doc-recurrence-months"
        value={state.recurrenceMonths}
        placeholder="Es. 12"
        onChange={(e) => {
          updateState('recurrenceMonths', e.target.value);
        }}
      />
    </>
  );
}

export function DocumentFormFields({
  state,
  updateState,
  buildings,
  condomini,
}: {
  state: FormState;
  updateState: UpdateState;
  buildings: { id: string; name: string }[];
  condomini: CondominoOpt[];
}): ReactElement {
  return (
    <div className="space-y-4">
      <TextField
        label="Nome"
        type="text"
        id="doc-name"
        value={state.name}
        placeholder="Es. Bilancio consuntivo 2025"
        maxLength={DOCUMENT_NAME_MAX}
        onChange={(e) => {
          updateState('name', e.target.value);
        }}
      />
      <ComboSelect
        label="Categoria"
        value={state.category}
        onChange={(v) => {
          updateState('category', v);
        }}
        options={DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: DOCUMENT_CATEGORY_LABELS[c] }))}
        placeholder="Seleziona"
      />
      <ComboSelect
        label="Immobile"
        value={state.buildingId}
        onChange={(v) => {
          updateState('buildingId', v);
          updateState('condominoId', '');
        }}
        options={[
          { value: '', label: 'Tutti gli immobili' },
          ...buildings.map((b) => ({ value: b.id, label: b.name })),
        ]}
        searchable
        placeholder="Tutti gli immobili"
      />
      {state.buildingId && (
        <ComboSelect
          label="Destinatario"
          value={state.condominoId}
          onChange={(v) => {
            updateState('condominoId', v);
          }}
          options={[
            { value: '', label: "Tutti i condomini dell'immobile" },
            ...condomini.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` })),
          ]}
          searchable
          placeholder="Tutti i condomini dell'immobile"
        />
      )}
      <TextField
        label="Note"
        type="text"
        id="doc-notes"
        value={state.notes}
        placeholder="Aggiungi note opzionali..."
        maxLength={DOCUMENT_NOTES_MAX}
        onChange={(e) => {
          updateState('notes', e.target.value);
        }}
      />
      {state.category === 'sicurezza' && <SecurityFields state={state} updateState={updateState} />}
    </div>
  );
}
