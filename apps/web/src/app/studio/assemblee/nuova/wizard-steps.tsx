'use client';

import { type ReactElement } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileUpload } from '@/components/shared/file-upload';
import { SearchBar } from '@/components/shared/search-bar';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { cn } from '@/lib/utils';

export interface CondominoOption {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  millesimi: number;
}

interface ParticipantsPagination {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
  search: string;
  setSearch: (s: string) => void;
  setPage: (p: number) => void;
}

export function ParticipantsStep({
  condomini: cond,
  selected,
  onToggle,
  onSelectAll,
  onDeselectAll,
  pagination,
}: {
  condomini: CondominoOption[];
  selected: string[];
  onToggle: (id: string) => void;
  onSelectAll?: () => void;
  onDeselectAll?: () => void;
  pagination: ParticipantsPagination;
}): ReactElement {
  const allSelected = cond.length > 0 && cond.every((c) => selected.includes(c.id));
  const noneSelected = selected.length === 0;
  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Partecipanti</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SearchBar value={pagination.search} onChange={pagination.setSearch} placeholder="Cerca condomino..." />
        {(onSelectAll ?? onDeselectAll) && cond.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {onSelectAll && (
              <Button variant="outline" size="sm" onClick={onSelectAll} disabled={allSelected}>
                Seleziona tutti
              </Button>
            )}
            {onDeselectAll && (
              <Button variant="outline" size="sm" onClick={onDeselectAll} disabled={noneSelected}>
                Deseleziona tutti
              </Button>
            )}
          </div>
        )}
        {cond.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nessun condomino associato a questo immobile.
          </p>
        ) : (
          <div className="space-y-2">
            {cond.map((c) => (
              <ParticipantRow
                key={c.id}
                c={c}
                selected={selected.includes(c.id)}
                onToggle={() => {
                  onToggle(c.id);
                }}
              />
            ))}
          </div>
        )}
        <PaginationControls
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrev={pagination.hasPrev}
          onPageChange={pagination.setPage}
        />
        <p className="text-xs text-muted-foreground text-center">{selected.length} condomini selezionati</p>
      </CardContent>
    </Card>
  );
}

function ParticipantRow({
  c,
  selected,
  onToggle,
}: {
  c: CondominoOption;
  selected: boolean;
  onToggle: () => void;
}): ReactElement {
  const borderCls = selected
    ? 'border-primary bg-primary/5'
    : 'border-muted bg-background hover:border-muted-foreground/20';
  const checkCls = selected ? 'bg-primary border-primary' : 'border-muted-foreground/30 bg-background';
  return (
    <button
      onClick={onToggle}
      className={cn('w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left', borderCls)}
    >
      <div className={cn('h-5 w-5 rounded-md border-2 flex items-center justify-center', checkCls)}>
        {selected && <Check className="h-3 w-3 text-primary-foreground" />}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">
          {c.firstName} {c.lastName}
        </p>
        <p className="text-xs text-muted-foreground">{c.email}</p>
      </div>
      <span className="text-xs font-mono text-muted-foreground">{c.millesimi} mill.</span>
    </button>
  );
}

export interface FormState {
  buildingId: string;
  type: string;
  title: string;
  date: string;
  time: string;
}

export function SummaryStep({
  form,
  buildingName,
  participantCount,
}: {
  form: FormState;
  buildingName: string;
  participantCount: number;
}): ReactElement {
  const typeLabel = form.type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria';
  const typeVariant = form.type === 'straordinaria' ? ('outline' as const) : ('secondary' as const);
  const dateStr = form.date ? `${new Date(form.date).toLocaleDateString('it-IT')} alle ${form.time}` : '-';
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Riepilogo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <SummaryRow label="Immobile" value={buildingName} />
            <SummaryRow label="Tipo">
              <Badge variant={typeVariant}>{typeLabel}</Badge>
            </SummaryRow>
            <SummaryRow label="Titolo" value={form.title} />
            <SummaryRow label="Data e ora" value={dateStr} />
            <SummaryRow label="Partecipanti" value={String(participantCount)} />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Documento di convocazione</CardTitle>
        </CardHeader>
        <CardContent>
          <FileUpload label="Carica il documento di convocazione" accept=".pdf,.doc,.docx" />
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}): ReactElement {
  return (
    <div className="flex justify-between py-2 border-b border-muted">
      <span className="text-muted-foreground">{label}</span>
      {children ?? <span className="font-medium">{value}</span>}
    </div>
  );
}

export function NavigationBar({
  step,
  canProceed,
  onBack,
  onNext,
  onFinish,
}: {
  step: number;
  canProceed: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}): ReactElement {
  return (
    <div className="flex items-center justify-between max-w-2xl mx-auto mt-8">
      <Button variant="outline" onClick={onBack}>
        <ChevronLeft className="h-4 w-4 mr-2" />
        Indietro
      </Button>
      {step < 3 ? (
        <Button onClick={onNext} disabled={!canProceed}>
          Avanti
          <ChevronRight className="h-4 w-4 ml-2" />
        </Button>
      ) : (
        <Button onClick={onFinish}>
          <Check className="h-4 w-4 mr-2" />
          Crea Assemblea
        </Button>
      )}
    </div>
  );
}
