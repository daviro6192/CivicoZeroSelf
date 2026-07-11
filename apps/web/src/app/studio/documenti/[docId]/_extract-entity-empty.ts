import type { ExtractedInvoiceDto, ExtractedBalanceSheetDto, ExtractedAssemblyDto } from '@civicozero/shared';
import type { EntityExtractionType } from '@civicozero/shared/types/enums';
import { buildInvoiceForm, type InvoiceFormState } from './_extract-form-invoice';
import { buildBalanceSheetForm, type BalanceSheetFormState } from './_extract-form-balance-sheet';
import { buildAssemblyForm, type AssemblyFormState } from './_extract-form-assembly';

export type FormUnion =
  | { kind: 'invoice'; form: InvoiceFormState }
  | { kind: 'balance_sheet'; form: BalanceSheetFormState }
  | { kind: 'assembly'; form: AssemblyFormState };

function emptyInvoice(): ExtractedInvoiceDto {
  return {
    number: '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: null,
    amount: 0,
    description: null,
    supplierName: '',
    supplierVat: null,
    supplierTaxId: null,
    paymentMethod: null,
    confidence: 0,
  };
}

function emptyBalanceSheet(): ExtractedBalanceSheetDto {
  return {
    year: new Date().getFullYear(),
    type: 'preventivo',
    total: 0,
    lines: [],
    confidence: 0,
  };
}

function emptyAssembly(): ExtractedAssemblyDto {
  return {
    title: '',
    type: 'ordinaria',
    date: new Date().toISOString().slice(0, 10),
    time: '18:00',
    location: '',
    convocation: null,
    agendaItems: [],
    confidence: 0,
  };
}

export function emptyForm(entityType: EntityExtractionType): FormUnion {
  if (entityType === 'invoice') {
    return { kind: 'invoice', form: buildInvoiceForm(emptyInvoice()) };
  }
  if (entityType === 'balance_sheet') {
    return { kind: 'balance_sheet', form: buildBalanceSheetForm(emptyBalanceSheet()) };
  }
  return { kind: 'assembly', form: buildAssemblyForm(emptyAssembly()) };
}

export function formFromResult(entityType: EntityExtractionType, parsed: unknown): FormUnion {
  if (entityType === 'invoice') {
    return { kind: 'invoice', form: buildInvoiceForm(parsed as ExtractedInvoiceDto) };
  }
  if (entityType === 'balance_sheet') {
    return { kind: 'balance_sheet', form: buildBalanceSheetForm(parsed as ExtractedBalanceSheetDto) };
  }
  return { kind: 'assembly', form: buildAssemblyForm(parsed as ExtractedAssemblyDto) };
}
