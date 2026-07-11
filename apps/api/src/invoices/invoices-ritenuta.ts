import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ConfirmInvoiceRitenutaDto, RITENUTA_TYPES } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

interface InvoiceForRitenuta {
  imponibile: unknown;
  ritenutaType: number | null;
  ritenutaAmount: unknown;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildRitenutaUpdate(
  invoice: InvoiceForRitenuta,
  type: number,
): { ritenutaType: number; ritenutaAmount: number | null } {
  if (type === 0) {
    return { ritenutaType: 0, ritenutaAmount: null };
  }
  const imponibile = Number(invoice.imponibile ?? 0);
  if (imponibile <= 0) {
    throw new BadRequestException('INVOICE_MISSING_IMPONIBILE');
  }
  return { ritenutaType: type, ritenutaAmount: round2((imponibile * type) / 100) };
}

// Manual 4/20/0 confirmation on an acquired, still unmatched invoice. Keeps the
// xml-declared amount when the confirmed rate matches it, recomputes otherwise.
export async function confirmInvoiceRitenuta(
  prisma: PrismaService,
  id: string,
  studioId: string,
  dto: ConfirmInvoiceRitenutaDto,
): Promise<void> {
  if (!(RITENUTA_TYPES as readonly number[]).includes(dto.ritenutaType)) {
    throw new BadRequestException('INVALID_RITENUTA_TYPE');
  }
  const invoice = await prisma.client.invoice.findUnique({
    where: { id },
    include: { building: { select: { studioId: true } }, _count: { select: { movementMatches: true } } },
  });
  if (!invoice || invoice.building.studioId !== studioId) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  if (invoice.state !== 'acquired' || invoice.status !== 'unpaid') {
    throw new ConflictException('INVOICE_NOT_CONFIRMABLE');
  }
  if (invoice._count.movementMatches > 0) {
    throw new ConflictException('INVOICE_ALREADY_MATCHED');
  }
  if (dto.ritenutaType === invoice.ritenutaType && invoice.ritenutaAmount !== null) {
    return;
  }
  await prisma.client.invoice.update({ where: { id }, data: buildRitenutaUpdate(invoice, dto.ritenutaType) });
}
