import { Prisma } from '@prisma/client';
import { InvoiceResponseDto, InvoiceStatus, InvoiceState, UpdateInvoiceDto } from '@civicozero/shared';

export interface InvoiceWithRelations {
  id: string;
  number: string;
  issueDate: Date;
  dueDate: Date | null;
  amount: Prisma.Decimal;
  description: string | null;
  status: InvoiceStatus;
  state: InvoiceState;
  imponibile: Prisma.Decimal | null;
  iva: Prisma.Decimal | null;
  aliquotaIva: Prisma.Decimal | null;
  ritenutaAmount: Prisma.Decimal | null;
  ritenutaType: number | null;
  fiscalYear: number | null;
  supplierPiva: string | null;
  supplierName: string | null;
  xmlDocumentId: string | null;
  paymentMethod: string | null;
  paymentNote: string | null;
  paidAt: Date | null;
  buildingId: string;
  building: { name: string };
  supplierId: string | null;
  supplier: { company: string } | null;
  maintenanceId: string | null;
  paidTransactionId: string | null;
  createdAt: Date;
}

function toOptionalNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : Number(value);
}

export function buildUpdateData(dto: UpdateInvoiceDto): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (dto.number !== undefined) {
    data.number = dto.number.trim();
  }
  if (dto.issueDate !== undefined) {
    data.issueDate = new Date(dto.issueDate);
  }
  if (dto.dueDate !== undefined) {
    data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
  }
  if (dto.amount !== undefined) {
    data.amount = dto.amount;
  }
  if (dto.description !== undefined) {
    data.description = dto.description;
  }
  if (dto.supplierId !== undefined) {
    data.supplierId = dto.supplierId;
  }
  if (dto.maintenanceId !== undefined) {
    data.maintenanceId = dto.maintenanceId;
  }
  return data;
}

export function toResponse(invoice: InvoiceWithRelations): InvoiceResponseDto {
  const dto = new InvoiceResponseDto();
  dto.id = invoice.id;
  dto.number = invoice.number;
  dto.issueDate = invoice.issueDate.toISOString().slice(0, 10);
  dto.dueDate = invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : null;
  dto.amount = Number(invoice.amount);
  dto.description = invoice.description;
  dto.status = invoice.status;
  dto.paymentMethod = invoice.paymentMethod;
  dto.paymentNote = invoice.paymentNote;
  dto.paidAt = invoice.paidAt ? invoice.paidAt.toISOString().slice(0, 10) : null;
  dto.buildingId = invoice.buildingId;
  dto.buildingName = invoice.building.name;
  dto.supplierId = invoice.supplierId;
  dto.supplierName = invoice.supplier?.company ?? invoice.supplierName ?? '';
  dto.state = invoice.state;
  dto.imponibile = toOptionalNumber(invoice.imponibile);
  dto.iva = toOptionalNumber(invoice.iva);
  dto.aliquotaIva = toOptionalNumber(invoice.aliquotaIva);
  dto.ritenutaAmount = toOptionalNumber(invoice.ritenutaAmount);
  dto.ritenutaType = invoice.ritenutaType;
  dto.fiscalYear = invoice.fiscalYear;
  dto.supplierPiva = invoice.supplierPiva;
  dto.xmlDocumentId = invoice.xmlDocumentId;
  dto.maintenanceId = invoice.maintenanceId;
  dto.paidTransactionId = invoice.paidTransactionId;
  dto.createdAt = invoice.createdAt.toISOString();
  return dto;
}
