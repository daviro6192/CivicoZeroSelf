import type { DocumentResponseDto } from '@civicozero/shared';
import { api } from '@/lib/api-client';
import type { InvoiceFormState } from './_extract-form-invoice';
import type { BalanceSheetFormState } from './_extract-form-balance-sheet';
import type { AssemblyFormState } from './_extract-form-assembly';

export async function submitInvoice(doc: DocumentResponseDto, form: InvoiceFormState): Promise<void> {
  if (form.supplierMode === 'existing' && !form.supplierId) {
    throw new Error('Seleziona un fornitore o creane uno nuovo');
  }
  if (form.supplierMode === 'create' && !form.supplierName.trim()) {
    throw new Error('Ragione sociale obbligatoria');
  }
  const supplierPart =
    form.supplierMode === 'existing'
      ? { supplierId: form.supplierId }
      : {
          supplierCreate: {
            company: form.supplierName,
            vat: form.supplierVat || undefined,
            taxId: form.supplierTaxId || undefined,
          },
        };
  await api(`/invoices/from-document`, {
    method: 'POST',
    body: JSON.stringify({
      documentId: doc.id,
      buildingId: doc.buildingId,
      number: form.number,
      issueDate: form.issueDate,
      dueDate: form.dueDate || undefined,
      amount: Number(form.amount),
      description: form.description || undefined,
      ...supplierPart,
    }),
  });
}

export async function submitBalanceSheet(doc: DocumentResponseDto, form: BalanceSheetFormState): Promise<void> {
  const lines = form.lines.filter((l) => l.category.trim() && l.amount > 0);
  if (lines.length === 0) {
    throw new Error('Almeno una voce con categoria e importo');
  }
  await api(`/balance-sheets/from-document`, {
    method: 'POST',
    body: JSON.stringify({
      documentId: doc.id,
      buildingId: doc.buildingId,
      year: Number(form.year),
      type: form.type,
      lines: lines.map((l) => ({ category: l.category.trim(), amount: l.amount, notes: l.notes })),
    }),
  });
}

export async function submitAssembly(doc: DocumentResponseDto, form: AssemblyFormState): Promise<void> {
  const items = form.agendaItems.filter((i) => i.title.trim());
  if (items.length === 0) {
    throw new Error("Almeno un punto all'ordine del giorno");
  }
  await api(`/assemblies/from-document`, {
    method: 'POST',
    body: JSON.stringify({
      documentId: doc.id,
      buildingId: doc.buildingId,
      title: form.title,
      type: form.type,
      date: form.date,
      time: form.time,
      location: form.location,
      convocation: form.convocation || undefined,
      agendaItems: items.map((i) => ({ title: i.title.trim(), description: i.description })),
    }),
  });
}
