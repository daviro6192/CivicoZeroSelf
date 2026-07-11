import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreateInvoiceFromDocumentDto } from '@civicozero/shared';
import type { PrismaService, TxClient } from '../prisma/prisma.service';

interface DocAvailabilityArgs {
  prisma: PrismaService;
  documentId: string;
  buildingId: string;
  studioId: string;
}

export async function assertDocumentAvailableForInvoice({
  prisma,
  documentId,
  buildingId,
  studioId,
}: DocAvailabilityArgs): Promise<void> {
  const doc = await prisma.client.document.findUnique({
    where: { id: documentId },
    include: {
      building: { select: { studioId: true } },
      invoiceSource: { select: { id: true } },
    },
  });
  if (!doc || !doc.building || doc.building.studioId !== studioId || doc.buildingId !== buildingId) {
    throw new NotFoundException('DOCUMENT_NOT_FOUND');
  }
  if (doc.invoiceSource) {
    throw new ConflictException('DOCUMENT_ALREADY_LINKED');
  }
}

export function validateInvoiceFromDocumentDto(dto: CreateInvoiceFromDocumentDto): void {
  if (!dto.supplierId && !dto.supplierCreate) {
    throw new BadRequestException('SUPPLIER_REQUIRED');
  }
  if (dto.supplierId && dto.supplierCreate) {
    throw new BadRequestException('SUPPLIER_AMBIGUOUS');
  }
}

interface SupplierCreatePayload {
  company: string;
  vat?: string;
  taxId?: string;
}

export async function createSupplierInline(
  tx: TxClient,
  studioId: string,
  payload: SupplierCreatePayload,
): Promise<string> {
  const created = await tx.supplier.create({
    data: {
      company: payload.company.trim(),
      contact: '',
      email: '',
      phone: '',
      piva: payload.vat?.trim() || payload.taxId?.trim() || '',
      category: 'altro',
      studioId,
    },
    select: { id: true },
  });
  return created.id;
}

export function mapInvoiceErrorToHttp(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    throw new ConflictException('INVOICE_NUMBER_ALREADY_EXISTS');
  }
  throw err;
}
