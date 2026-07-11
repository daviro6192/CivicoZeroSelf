'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { FileText, Send, Download, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { api, apiPostDownload } from '@/lib/api-client';
import { CONVOCATION_TEXT_MAX } from '@/lib/validators';
import { toast } from 'sonner';
import type { AssemblyResponseDto } from '@civicozero/shared/dto/assemblies';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';

import { TextareaField } from '@/components/ui/textarea-field';
interface CondominoSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  millesimi: number;
}

interface RecipientsFilters extends Record<string, string | undefined> {
  buildingId: string;
}

const RECIPIENTS_COLUMNS: DataListColumn<CondominoSummary>[] = [
  {
    header: 'Condomino',
    cell: (c) => (
      <span className="font-medium text-gray-800">
        {c.firstName} {c.lastName}
      </span>
    ),
  },
  { header: 'Email', cell: (c) => <span className="text-gray-500">{c.email}</span> },
  {
    header: 'Millesimi',
    cell: (c) => <span className="font-mono">{c.millesimi}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
];

function RecipientsTable({ items }: { items: CondominoSummary[] }): ReactElement {
  return (
    <DataList
      data={items}
      columns={RECIPIENTS_COLUMNS}
      renderMobile={(c) => (
        <div className="space-y-1">
          <p className="text-sm font-medium truncate">
            {c.firstName} {c.lastName}
          </p>
          <p className="text-xs text-muted-foreground truncate">{c.email}</p>
          <p className="text-xs text-muted-foreground font-mono">{c.millesimi} mill.</p>
        </div>
      )}
      rowKey={(c) => c.id}
    />
  );
}

function RecipientsCard({ buildingId }: { buildingId: string }): ReactElement {
  const {
    data: bCond,
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<CondominoSummary, RecipientsFilters>({
    endpoint: '/condomini',
    initialFilters: { buildingId },
    errorMessage: 'Errore nel caricamento dei destinatari',
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4 text-primary-400" />
            Destinatari
          </CardTitle>
          <Badge>{total} condomini</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <RecipientsTable items={bCond} />
        <div className="px-4 pb-4">
          <PaginationControls
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            hasNext={hasNext}
            hasPrev={hasPrev}
            onPageChange={setPage}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function ConvocationDetails({ assembly }: { assembly: AssemblyResponseDto }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Dettagli Assemblea</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Titolo</p>
            <p className="text-sm font-medium text-gray-800">{assembly.title}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Tipo</p>
            <Badge>{assembly.type}</Badge>
          </div>
          <div>
            <p className="text-xs text-gray-500">Data</p>
            <p className="text-sm text-gray-800">
              {new Date(assembly.date).toLocaleDateString('it-IT', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })}{' '}
              {assembly.endTime ? `${assembly.time} - ${assembly.endTime}` : assembly.time}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Luogo</p>
            <p className="text-sm text-gray-800">{assembly.location ? assembly.location : 'Da definire'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ConvocationPage(): ReactElement {
  const params = useParams();
  const assemblyId = params.id as string;
  const [assembly, setAssembly] = useState<AssemblyResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [customText, setCustomText] = useState('');

  const load = useCallback(async () => {
    try {
      const a = await api<AssemblyResponseDto>(`/assemblies/${assemblyId}`);
      setAssembly(a);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [assemblyId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="text-sm text-muted-foreground py-8 text-center">Caricamento...</div>;
  }

  if (!assembly) {
    return <EmptyState icon={FileText} title="Assemblea non trovata" />;
  }

  return (
    <div>
      <PageHeader
        title="Genera Convocazione"
        breadcrumbs={[
          { label: 'Assemblee', href: '/studio/assemblee' },
          { label: assembly.title, href: `/studio/assemblee/${assemblyId}` },
          { label: 'Convocazione' },
        ]}
      />

      <div className="max-w-3xl space-y-6">
        <ConvocationDetails assembly={assembly} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Testo Personalizzato</CardTitle>
          </CardHeader>
          <CardContent>
            <TextareaField
              label="Messaggio aggiuntivo (opzionale)"
              value={customText}
              placeholder="Aggiungi un messaggio personalizzato alla convocazione..."
              maxLength={CONVOCATION_TEXT_MAX}
              onChange={(e) => {
                setCustomText(e.target.value);
              }}
              textareaClassName="min-h-[100px]"
            />
          </CardContent>
        </Card>

        <RecipientsCard buildingId={assembly.buildingId} />

        <ConvocationActions assemblyId={assemblyId} customText={customText} status={assembly.status} />
      </div>
    </div>
  );
}

async function generateConvocation(assemblyId: string, customText: string): Promise<void> {
  await apiPostDownload(`/assemblies/${assemblyId}/convocation/generate`, { customText }, 'convocazione.pdf');
  toast.success('Convocazione scaricata');
}

async function sendConvocation(assemblyId: string, customText: string): Promise<void> {
  await api(`/assemblies/${assemblyId}/convocation/send`, {
    method: 'POST',
    body: JSON.stringify({ customText }),
  });
  toast.success('Convocazione inviata');
}

function ConvocationActions({
  assemblyId,
  customText,
  status,
}: {
  assemblyId: string;
  customText: string;
  status: string;
}): ReactElement {
  const handle = (fn: () => Promise<void>): void => {
    void fn().catch(() => {});
  };
  const isBozza = status === 'bozza';
  const canSend = status === 'convocata';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <Button
        variant="outline"
        className="w-full sm:w-auto"
        onClick={() => {
          handle(() => generateConvocation(assemblyId, customText));
        }}
      >
        <Download className="h-4 w-4" />
        Genera PDF
      </Button>
      {(isBozza || canSend) && (
        <Button
          className="w-full sm:w-auto"
          disabled={!canSend}
          onClick={() => {
            handle(() => sendConvocation(assemblyId, customText));
          }}
        >
          <Send className="h-4 w-4" />
          {canSend ? 'Reinvia convocazione' : 'Invia convocazione'}
        </Button>
      )}
      {isBozza && (
        <p className="text-sm text-muted-foreground">
          L'invio avviene con "Convoca Assemblea" dalla pagina di dettaglio
        </p>
      )}
      {!isBozza && !canSend && <p className="text-sm text-muted-foreground">Convocazione già inviata</p>}
    </div>
  );
}
