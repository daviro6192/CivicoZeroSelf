import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InvoiceStatus, TransactionType, TransactionSource } from '@prisma/client';
import {
  CreateInvoiceDto,
  UpdateInvoiceDto,
  MarkInvoicePaidDto,
  InvoiceResponseDto,
  ListInvoicesQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  CreateInvoiceFromDocumentDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  assertDocumentAvailableForInvoice,
  validateInvoiceFromDocumentDto,
  createSupplierInline,
  mapInvoiceErrorToHttp,
} from './invoices-from-document.helpers';
import { InvoiceWithRelations, buildUpdateData, toResponse } from './invoices.mappers';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(studioId: string, query: ListInvoicesQueryDto): Promise<PaginatedResponseDto<InvoiceResponseDto>> {
    const where = this.buildListWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.invoice.findMany({
        where,
        include: { building: { select: { name: true } }, supplier: { select: { company: true } } },
        ...paginateQuery(query),
        orderBy: { issueDate: 'desc' },
      }),
      this.prisma.client.invoice.count({ where }),
    ]);
    return {
      data: (items as unknown as InvoiceWithRelations[]).map(toResponse),
      meta: buildPaginationMeta(total, query),
    };
  }

  async get(id: string, studioId: string): Promise<InvoiceResponseDto> {
    const invoice = await this.resolve(id, studioId);
    return toResponse(invoice);
  }

  async create(studioId: string, dto: CreateInvoiceDto): Promise<InvoiceResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    await this.assertSupplierInStudio(dto.supplierId, studioId);
    if (dto.maintenanceId) {
      await this.assertMaintenanceInBuilding(dto.maintenanceId, dto.buildingId);
    }
    await this.assertNotExisting(dto.buildingId, dto.supplierId, dto.number.trim());
    const created = await this.prisma.client.invoice.create({
      data: {
        number: dto.number.trim(),
        issueDate: new Date(dto.issueDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        amount: dto.amount,
        description: dto.description,
        buildingId: dto.buildingId,
        supplierId: dto.supplierId,
        maintenanceId: dto.maintenanceId,
      },
      include: { building: { select: { name: true } }, supplier: { select: { company: true } } },
    });
    return toResponse(created as unknown as InvoiceWithRelations);
  }

  async update(id: string, studioId: string, dto: UpdateInvoiceDto): Promise<InvoiceResponseDto> {
    const invoice = await this.resolve(id, studioId);
    if (invoice.status === 'paid') {
      throw new ConflictException('INVOICE_ALREADY_PAID');
    }
    if (dto.supplierId) {
      await this.assertSupplierInStudio(dto.supplierId, studioId);
    }
    if (dto.maintenanceId) {
      await this.assertMaintenanceInBuilding(dto.maintenanceId, invoice.buildingId);
    }
    const data = buildUpdateData(dto);
    const updated = await this.prisma.client.invoice.update({
      where: { id },
      data,
      include: { building: { select: { name: true } }, supplier: { select: { company: true } } },
    });
    return toResponse(updated as unknown as InvoiceWithRelations);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const invoice = await this.resolve(id, studioId);
    if (invoice.paidTransactionId) {
      throw new ConflictException('INVOICE_HAS_PAYMENT');
    }
    await this.prisma.client.invoice.delete({ where: { id } });
  }

  async createFromDocument(studioId: string, dto: CreateInvoiceFromDocumentDto): Promise<InvoiceResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    await assertDocumentAvailableForInvoice({
      prisma: this.prisma,
      documentId: dto.documentId,
      buildingId: dto.buildingId,
      studioId,
    });
    validateInvoiceFromDocumentDto(dto);
    if (dto.supplierId) {
      await this.assertSupplierInStudio(dto.supplierId, studioId);
      await this.assertNotExisting(dto.buildingId, dto.supplierId, dto.number.trim());
    }
    try {
      const created = await this.prisma.client.$transaction(async (tx) => {
        const supplierId =
          dto.supplierId ?? (await createSupplierInline(tx, studioId, dto.supplierCreate ?? { company: '' }));
        return tx.invoice.create({
          data: {
            number: dto.number.trim(),
            issueDate: new Date(dto.issueDate),
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
            amount: dto.amount,
            description: dto.description,
            buildingId: dto.buildingId,
            supplierId,
            sourceDocumentId: dto.documentId,
          },
          include: { building: { select: { name: true } }, supplier: { select: { company: true } } },
        });
      });
      return toResponse(created as unknown as InvoiceWithRelations);
    } catch (err) {
      mapInvoiceErrorToHttp(err);
    }
  }

  async markPaid(id: string, studioId: string, dto: MarkInvoicePaidDto): Promise<InvoiceResponseDto> {
    const invoice = await this.resolve(id, studioId);
    if (invoice.status === 'paid') {
      throw new ConflictException('INVOICE_ALREADY_PAID');
    }
    if (invoice.state !== 'acquired' || !invoice.supplierId || !invoice.supplier) {
      throw new ConflictException('INVOICE_NOT_ACQUIRED');
    }
    const paidDate = new Date(dto.paidAt);
    if (Number.isNaN(paidDate.getTime())) {
      throw new BadRequestException('INVALID_PAYMENT_DATE');
    }
    const supplierCompany = invoice.supplier.company;
    const updated = await this.prisma.client.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          date: paidDate,
          description: `Fattura ${invoice.number} - ${supplierCompany}`,
          amount: invoice.amount,
          type: TransactionType.uscita,
          category: 'fattura',
          source: TransactionSource.supplier,
          paidAt: paidDate,
          buildingId: invoice.buildingId,
          supplierId: invoice.supplierId,
          maintenanceId: invoice.maintenanceId,
        },
      });
      return tx.invoice.update({
        where: { id },
        data: {
          status: InvoiceStatus.paid,
          paidAt: paidDate,
          paymentMethod: dto.paymentMethod,
          paymentNote: dto.paymentNote,
          paidTransactionId: transaction.id,
        },
        include: { building: { select: { name: true } }, supplier: { select: { company: true } } },
      });
    });
    return toResponse(updated as unknown as InvoiceWithRelations);
  }

  private async resolve(id: string, studioId: string): Promise<InvoiceWithRelations> {
    const invoice = await this.prisma.client.invoice.findUnique({
      where: { id },
      include: { building: { select: { name: true, studioId: true } }, supplier: { select: { company: true } } },
    });
    if (!invoice || invoice.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return invoice as unknown as InvoiceWithRelations;
  }

  private buildListWhere(studioId: string, query: ListInvoicesQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { building: { studioId } };
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.supplierId) {
      where.supplierId = query.supplierId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.state) {
      where.state = query.state;
    }
    return where;
  }

  private async assertNotExisting(buildingId: string, supplierId: string, number: string): Promise<void> {
    const existing = await this.prisma.client.invoice.findFirst({
      where: { buildingId, supplierId, number },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('INVOICE_NUMBER_ALREADY_EXISTS');
    }
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const b = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!b || b.studioId !== studioId || !b.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }

  private async assertSupplierInStudio(supplierId: string, studioId: string): Promise<void> {
    const s = await this.prisma.client.supplier.findUnique({ where: { id: supplierId } });
    if (!s || s.studioId !== studioId) {
      throw new NotFoundException('SUPPLIER_NOT_FOUND');
    }
  }

  private async assertMaintenanceInBuilding(maintenanceId: string, buildingId: string): Promise<void> {
    const m = await this.prisma.client.maintenance.findUnique({ where: { id: maintenanceId } });
    if (!m || m.buildingId !== buildingId) {
      throw new NotFoundException('MAINTENANCE_NOT_FOUND');
    }
  }
}
