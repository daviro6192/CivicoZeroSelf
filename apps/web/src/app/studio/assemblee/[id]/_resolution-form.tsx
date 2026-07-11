'use client';

import { type ReactElement, useState } from 'react';
import { Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { RESOLUTION_TITLE_MAX } from '@/lib/validators';
import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';

interface AgendaItem {
  id: string;
  title: string;
  order: number;
  addedDuringSession?: boolean;
}

const MAJORITY_OPTIONS = [
  { value: 'ordinaria', label: 'Ordinaria' },
  { value: 'qualificata', label: 'Qualificata' },
  { value: 'speciale', label: 'Speciale' },
  { value: 'unanime', label: 'Unanime' },
];

interface ResolutionFormState {
  title: string;
  setTitle: (v: string) => void;
  majority: string;
  setMajority: (v: string) => void;
  votesFor: string;
  setVotesFor: (v: string) => void;
  votesAgainst: string;
  setVotesAgainst: (v: string) => void;
  submitting: boolean;
  submit: () => void;
}

function useResolutionForm(assemblyId: string, onAdded: () => void): ResolutionFormState {
  const [title, setTitle] = useState('');
  const [majority, setMajority] = useState('ordinaria');
  const [votesFor, setVotesFor] = useState('');
  const [votesAgainst, setVotesAgainst] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submit = (): void => {
    setSubmitting(true);
    void api(`/assemblies/${assemblyId}/resolutions`, {
      method: 'POST',
      body: JSON.stringify({
        title,
        majorityType: majority,
        votesFor: Number(votesFor),
        votesAgainst: Number(votesAgainst),
      }),
    })
      .then(() => {
        toast.success('Delibera registrata');
        setTitle('');
        setVotesFor('');
        setVotesAgainst('');
        onAdded();
      })
      .catch(() => {})
      .finally(() => {
        setSubmitting(false);
      });
  };
  return {
    title,
    setTitle,
    majority,
    setMajority,
    votesFor,
    setVotesFor,
    votesAgainst,
    setVotesAgainst,
    submitting,
    submit,
  };
}

function buildAgendaSelectOptions(items: AgendaItem[]): { value: string; label: string }[] {
  // points raised during the session are not in the convocation agenda:
  // no valid resolution can be tied to them (art. 66 c.c.)
  const sorted = [...items].filter((it) => !it.addedDuringSession).sort((a, b) => a.order - b.order);
  return [
    { value: '', label: 'Delibera libera (titolo manuale)' },
    ...sorted.map((it, i) => ({ value: it.id, label: `${String(i + 1)}. ${it.title}` })),
  ];
}

function VoteFields({ f }: { f: ResolutionFormState }): ReactElement {
  return (
    <div className="grid grid-cols-2 gap-4">
      <TextField
        label="Millesimi a favore"
        type="number"
        value={f.votesFor}
        onChange={(e) => {
          f.setVotesFor(e.target.value);
        }}
      />
      <TextField
        label="Millesimi contrari"
        type="number"
        value={f.votesAgainst}
        onChange={(e) => {
          f.setVotesAgainst(e.target.value);
        }}
      />
    </div>
  );
}

export function ResolutionForm({
  assemblyId,
  agendaItems,
  onAdded,
}: {
  assemblyId: string;
  agendaItems: AgendaItem[];
  onAdded: () => void;
}): ReactElement {
  const f = useResolutionForm(assemblyId, onAdded);
  const [selectedAgendaId, setSelectedAgendaId] = useState('');
  const agendaOptions = buildAgendaSelectOptions(agendaItems);
  const onAgendaChange = (id: string): void => {
    setSelectedAgendaId(id);
    const it = agendaItems.find((x) => x.id === id);
    if (it) {
      f.setTitle(it.title);
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nuova Delibera</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {agendaItems.length > 0 && (
          <FormField label="Ordine del giorno">
            <ComboSelect value={selectedAgendaId} onChange={onAgendaChange} options={agendaOptions} />
          </FormField>
        )}
        <TextField
          label="Titolo"
          type="text"
          value={f.title}
          placeholder="Titolo delibera"
          maxLength={RESOLUTION_TITLE_MAX}
          onChange={(e) => {
            f.setTitle(e.target.value);
          }}
        />
        <FormField label="Tipo maggioranza">
          <ComboSelect value={f.majority} onChange={f.setMajority} options={MAJORITY_OPTIONS} />
        </FormField>
        <VoteFields f={f} />
        <Button onClick={f.submit} disabled={!f.title || !f.votesFor || f.submitting}>
          <Plus className="h-4 w-4 mr-2" />
          Registra Delibera
        </Button>
      </CardContent>
    </Card>
  );
}
