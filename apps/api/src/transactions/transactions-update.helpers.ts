import { PrismaService } from '../prisma/prisma.service';
import { UpdateTransactionDto } from '@civicozero/shared';

const UPDATE_KEYS = [
  'description',
  'amount',
  'type',
  'category',
  'source',
  'supplierId',
  'condominoId',
  'maintenanceId',
  'rateId',
  'netAmount',
  'vatRate',
] as const;

export function buildUpdateFields(dto: UpdateTransactionDto): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (dto.date !== undefined) {
    fields.date = new Date(dto.date);
  }
  for (const key of UPDATE_KEYS) {
    if (dto[key] !== undefined) {
      fields[key] = dto[key];
    }
  }
  if (dto.paymentDueDate !== undefined) {
    fields.paymentDueDate = dto.paymentDueDate ? new Date(dto.paymentDueDate) : null;
  }
  if (dto.paidAt !== undefined) {
    fields.paidAt = dto.paidAt ? new Date(dto.paidAt) : null;
  }
  if (dto.fiscalYear !== undefined) {
    fields.fiscalYear = dto.fiscalYear;
  }
  return fields;
}

export async function recalculateVat(
  prisma: PrismaService,
  id: string,
  dto: UpdateTransactionDto,
  fields: Record<string, unknown>,
): Promise<void> {
  if (dto.netAmount === undefined && dto.vatRate === undefined) {
    return;
  }
  const current = await prisma.client.transaction.findUnique({ where: { id } });
  const netAmount = dto.netAmount ?? (current ? Number(current.netAmount) : undefined);
  const vatRate = dto.vatRate ?? (current ? Number(current.vatRate) : undefined);
  if (netAmount !== undefined && vatRate !== undefined) {
    fields.vatAmount = (netAmount * vatRate) / 100;
  }
}
