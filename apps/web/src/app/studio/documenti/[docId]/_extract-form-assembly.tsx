'use client';

import { type ReactElement } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ExtractedAssemblyDto, ExtractedAssemblyAgendaItemDto } from '@civicozero/shared';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { NativeInput } from './_extract-form-shared';

export interface AssemblyFormState {
  title: string;
  type: 'ordinaria' | 'straordinaria';
  date: string;
  time: string;
  location: string;
  convocation: 'first' | 'second' | '';
  agendaItems: ExtractedAssemblyAgendaItemDto[];
}

export function buildAssemblyForm(d: ExtractedAssemblyDto): AssemblyFormState {
  return {
    title: d.title || 'Assemblea',
    type: d.type,
    date: d.date,
    time: d.time || '18:00',
    location: d.location,
    convocation: d.convocation ?? '',
    agendaItems: d.agendaItems.length > 0 ? d.agendaItems : [{ title: '' }],
  };
}

function PairToggle({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="flex gap-2">
        {options.map((o) => (
          <Button
            key={o.value}
            size="sm"
            variant={value === o.value ? 'default' : 'outline'}
            onClick={() => {
              onChange(o.value);
            }}
            className="flex-1"
          >
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function AgendaItemRow({
  item,
  idx,
  onUpdate,
  onRemove,
}: {
  item: ExtractedAssemblyAgendaItemDto;
  idx: number;
  onUpdate: (patch: Partial<ExtractedAssemblyAgendaItemDto>) => void;
  onRemove: () => void;
}): ReactElement {
  return (
    <div className="flex gap-2 items-start">
      <input
        type="text"
        value={item.title}
        onChange={(e) => {
          onUpdate({ title: e.target.value });
        }}
        placeholder={`Punto ${String(idx + 1)}`}
        className="h-10 flex-1 rounded-xl border bg-white px-3 text-sm border-gray-200"
      />
      <Button size="icon" variant="ghost" onClick={onRemove} aria-label="Rimuovi">
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

type UpdateFn = <K extends keyof AssemblyFormState>(k: K, v: AssemblyFormState[K]) => void;

function AssemblyToggles({ form, update }: { form: AssemblyFormState; update: UpdateFn }): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <PairToggle
        label="Tipo"
        value={form.type}
        options={[
          { value: 'ordinaria', label: 'Ordinaria' },
          { value: 'straordinaria', label: 'Straordinaria' },
        ]}
        onChange={(v) => {
          update('type', v as 'ordinaria' | 'straordinaria');
        }}
      />
      <PairToggle
        label="Convocazione"
        value={form.convocation}
        options={[
          { value: 'first', label: 'Prima' },
          { value: 'second', label: 'Seconda' },
        ]}
        onChange={(v) => {
          update('convocation', v as 'first' | 'second' | '');
        }}
      />
    </div>
  );
}

function AssemblyDateTime({ form, update }: { form: AssemblyFormState; update: UpdateFn }): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <NativeInput
        label="Data"
        id="ext-ass-date"
        type="date"
        value={form.date}
        onChange={(v) => {
          update('date', v);
        }}
        required
      />
      <NativeInput
        label="Ora"
        id="ext-ass-time"
        type="time"
        value={form.time}
        onChange={(v) => {
          update('time', v);
        }}
        required
      />
    </div>
  );
}

function AgendaItemsBlock({ form, update }: { form: AssemblyFormState; update: UpdateFn }): ReactElement {
  const updateItem = (idx: number, patch: Partial<ExtractedAssemblyAgendaItemDto>): void => {
    update(
      'agendaItems',
      form.agendaItems.map((it, i) => (i === idx ? { title: it.title, description: it.description, ...patch } : it)),
    );
  };
  const removeItem = (idx: number): void => {
    update(
      'agendaItems',
      form.agendaItems.filter((_, i) => i !== idx),
    );
  };
  const addItem = (): void => {
    update('agendaItems', [...form.agendaItems, { title: '' }]);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">
          Ordine del giorno ({String(form.agendaItems.length)})
        </label>
        <Button size="sm" variant="ghost" onClick={addItem}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          Aggiungi
        </Button>
      </div>
      {form.agendaItems.map((item, idx) => (
        <AgendaItemRow
          key={idx}
          item={item}
          idx={idx}
          onUpdate={(patch) => {
            updateItem(idx, patch);
          }}
          onRemove={() => {
            removeItem(idx);
          }}
        />
      ))}
    </div>
  );
}

export function AssemblyFields({ form, update }: { form: AssemblyFormState; update: UpdateFn }): ReactElement {
  return (
    <div className="space-y-3">
      <TextField
        label="Titolo"
        id="ext-ass-title"
        value={form.title}
        onChange={(e) => {
          update('title', e.target.value);
        }}
        required
      />
      <AssemblyToggles form={form} update={update} />
      <AssemblyDateTime form={form} update={update} />
      <TextField
        label="Luogo"
        id="ext-ass-loc"
        value={form.location}
        onChange={(e) => {
          update('location', e.target.value);
        }}
        required
      />
      <AgendaItemsBlock form={form} update={update} />
    </div>
  );
}
