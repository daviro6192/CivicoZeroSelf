'use client';

import { type ReactElement, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { FileText, Plus, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataList } from '@/components/shared/data-list';
import { EmptyState } from '@/components/shared/empty-state';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { api } from '@/lib/api-client';
import type { InvoiceResponseDto } from '@civicozero/shared/dto/invoices';
import { CreateInvoiceDialog, MarkPaidDialog } from './fatture-dialogs';
import { ImportXmlDialog } from './fatture-import-dialog';
import { AssignSupplierDialog } from './fatture-assign-supplier-dialog';
import { RitenutaDialog } from './fatture-ritenuta-dialog';
import { buildColumns, renderMobile, type InvoiceActions } from './fatture-columns';
import { useFatture, type SupplierOption } from './fatture-data';

interface FattureTabProps {
  selectedBuilding: string;
}

export function FattureTab({ selectedBuilding }: FattureTabProps): ReactElement {
  const data = useFatture(selectedBuilding);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState<InvoiceResponseDto | null>(null);
  const [assignInvoice, setAssignInvoice] = useState<InvoiceResponseDto | null>(null);
  const [ritenutaInvoice, setRitenutaInvoice] = useState<InvoiceResponseDto | null>(null);

  const handleDelete = useCallback(
    async (id: string): Promise<void> => {
      if (!window.confirm('Eliminare definitivamente la fattura?')) {
        return;
      }
      try {
        await api(`/invoices/${id}`, { method: 'DELETE' });
        toast.success('Fattura eliminata');
        void data.reload();
      } catch {}
    },
    [data],
  );

  const handleUnlock = useCallback(
    async (invoice: InvoiceResponseDto): Promise<void> => {
      try {
        await api(`/invoices/${invoice.id}/unlock-duplicate`, { method: 'POST' });
        toast.success('Fattura sbloccata');
        void data.reload();
      } catch {}
    },
    [data],
  );

  const actions: InvoiceActions = {
    onPay: setPayInvoice,
    onAssign: setAssignInvoice,
    onUnlock: (invoice): void => {
      void handleUnlock(invoice);
    },
    onRitenuta: setRitenutaInvoice,
    onDelete: (id): void => {
      void handleDelete(id);
    },
  };

  return (
    <div className="space-y-4">
      <FattureHeader
        total={data.total}
        onCreate={() => {
          setCreateOpen(true);
        }}
        onImport={() => {
          setImportOpen(true);
        }}
      />
      <FattureList invoices={data.invoices} actions={actions} />
      <PaginationControls
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        limit={20}
        hasNext={data.hasNext}
        hasPrev={data.hasPrev}
        onPageChange={data.setPage}
      />
      <FattureDialogs
        buildingId={selectedBuilding}
        suppliers={data.suppliers}
        reload={() => void data.reload()}
        createOpen={createOpen}
        setCreateOpen={setCreateOpen}
        importOpen={importOpen}
        setImportOpen={setImportOpen}
        payInvoice={payInvoice}
        setPayInvoice={setPayInvoice}
        assignInvoice={assignInvoice}
        setAssignInvoice={setAssignInvoice}
        ritenutaInvoice={ritenutaInvoice}
        setRitenutaInvoice={setRitenutaInvoice}
      />
    </div>
  );
}

interface FattureDialogsProps {
  buildingId: string;
  suppliers: SupplierOption[];
  reload: () => void;
  createOpen: boolean;
  setCreateOpen: (v: boolean) => void;
  importOpen: boolean;
  setImportOpen: (v: boolean) => void;
  payInvoice: InvoiceResponseDto | null;
  setPayInvoice: (i: InvoiceResponseDto | null) => void;
  assignInvoice: InvoiceResponseDto | null;
  setAssignInvoice: (i: InvoiceResponseDto | null) => void;
  ritenutaInvoice: InvoiceResponseDto | null;
  setRitenutaInvoice: (i: InvoiceResponseDto | null) => void;
}

function FattureDialogs(p: FattureDialogsProps): ReactElement {
  return (
    <>
      <CreateInvoiceDialog
        open={p.createOpen}
        onClose={() => {
          p.setCreateOpen(false);
        }}
        buildingId={p.buildingId}
        suppliers={p.suppliers}
        onCreated={() => {
          p.setCreateOpen(false);
          p.reload();
        }}
      />
      <ImportXmlDialog
        open={p.importOpen}
        onClose={() => {
          p.setImportOpen(false);
        }}
        buildingId={p.buildingId}
        onImported={p.reload}
      />
      <AssignSupplierDialog
        invoice={p.assignInvoice}
        suppliers={p.suppliers}
        onClose={() => {
          p.setAssignInvoice(null);
        }}
        onAssigned={() => {
          p.setAssignInvoice(null);
          p.reload();
        }}
      />
      {p.payInvoice && (
        <MarkPaidDialog
          invoice={p.payInvoice}
          onClose={() => {
            p.setPayInvoice(null);
          }}
          onMarked={() => {
            p.setPayInvoice(null);
            p.reload();
          }}
        />
      )}
      <RitenutaDialog
        invoice={p.ritenutaInvoice}
        onClose={() => {
          p.setRitenutaInvoice(null);
        }}
        onConfirmed={p.reload}
      />
    </>
  );
}

function FattureHeader({
  total,
  onCreate,
  onImport,
}: {
  total: number;
  onCreate: () => void;
  onImport: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="text-sm text-muted-foreground">
        {total} {total === 1 ? 'fattura' : 'fatture'}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onImport}>
          <FileUp className="h-4 w-4 mr-1.5" />
          Importa XML
        </Button>
        <Button size="sm" onClick={onCreate}>
          <Plus className="h-4 w-4 mr-1.5" />
          Nuova fattura
        </Button>
      </div>
    </div>
  );
}

function FattureList({ invoices, actions }: { invoices: InvoiceResponseDto[]; actions: InvoiceActions }): ReactElement {
  if (invoices.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Nessuna fattura"
        description="Importa gli XML FatturaPA o aggiungi la prima fattura manualmente."
      />
    );
  }
  return (
    <Card>
      <CardContent className="p-0">
        <DataList<InvoiceResponseDto>
          data={invoices}
          columns={buildColumns(actions)}
          rowKey={(i) => i.id}
          renderMobile={(i) => renderMobile(i, actions)}
        />
      </CardContent>
    </Card>
  );
}
