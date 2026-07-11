import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { SupplierCategory } from '@prisma/client';
import {
  ListSupplierLinkRequestsQueryDto,
  SupplierLinkRequestResponseDto,
  SupplierLinkRequestSummaryDto,
  SupplierResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { mapLinkRequest, LinkRequestRecord } from './supplier-link-requests.mappers';
import { mapToResponse } from './suppliers.mappers';

const LINK_REQUEST_INCLUDE = {
  fromStudio: { select: { name: true } },
} as const;

@Injectable()
export class SupplierLinkRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(
    userId: string,
    query: ListSupplierLinkRequestsQueryDto,
  ): Promise<PaginatedResponseDto<SupplierLinkRequestResponseDto>> {
    const where: Record<string, unknown> = { toUserId: userId };
    if (query.status) {
      where.status = query.status;
    }
    const [items, total] = await Promise.all([
      this.prisma.client.supplierLinkRequest.findMany({
        where,
        include: LINK_REQUEST_INCLUDE,
        ...paginateQuery(query),
        orderBy: { requestedAt: 'desc' },
      }),
      this.prisma.client.supplierLinkRequest.count({ where }),
    ]);
    const data = (items as unknown as LinkRequestRecord[]).map(mapLinkRequest);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<SupplierLinkRequestResponseDto>;
  }

  async getSummaryForUser(userId: string): Promise<SupplierLinkRequestSummaryDto> {
    const pendingCount = await this.prisma.client.supplierLinkRequest.count({
      where: { toUserId: userId, status: 'pending', expiresAt: { gt: new Date() } },
    });
    return { pendingCount };
  }

  async accept(id: string, userId: string): Promise<SupplierResponseDto> {
    const request = await this.loadPending(id, userId);
    return this.prisma.client.$transaction(async (tx) => {
      const existing = await tx.supplier.findFirst({
        where: { studioId: request.fromStudioId, userId, isActive: true },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException('SUPPLIER_LINK_ALREADY_EXISTS');
      }
      const supplier = await tx.supplier.create({
        data: {
          company: request.company,
          contact: request.contact,
          email: request.email,
          phone: request.phone,
          piva: request.piva,
          iban: request.iban,
          address: request.address,
          category: request.category as SupplierCategory,
          studioId: request.fromStudioId,
          userId,
          ...(request.buildingIds.length && {
            buildings: { connect: request.buildingIds.map((bid) => ({ id: bid })) },
          }),
        },
      });
      await tx.supplierLinkRequest.update({
        where: { id: request.id },
        data: { status: 'accepted', respondedAt: new Date(), createdSupplierId: supplier.id },
      });
      return mapToResponse(supplier, 0);
    });
  }

  async reject(id: string, userId: string): Promise<{ message: string }> {
    const request = await this.loadPending(id, userId);
    await this.prisma.client.supplierLinkRequest.update({
      where: { id: request.id },
      data: { status: 'rejected', respondedAt: new Date() },
    });
    return { message: 'Richiesta rifiutata' };
  }

  private async loadPending(
    id: string,
    userId: string,
  ): Promise<{
    id: string;
    fromStudioId: string;
    company: string;
    contact: string;
    email: string;
    phone: string;
    piva: string;
    iban: string | null;
    address: string | null;
    category: string;
    buildingIds: string[];
    expiresAt: Date;
  }> {
    const request = await this.prisma.client.supplierLinkRequest.findUnique({ where: { id } });
    if (!request || request.toUserId !== userId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (request.status !== 'pending') {
      throw new BadRequestException('LINK_REQUEST_ALREADY_PROCESSED');
    }
    if (request.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('LINK_REQUEST_EXPIRED');
    }
    return {
      id: request.id,
      fromStudioId: request.fromStudioId,
      company: request.company,
      contact: request.contact,
      email: request.email,
      phone: request.phone,
      piva: request.piva,
      iban: request.iban,
      address: request.address,
      category: request.category,
      buildingIds: request.buildingIds,
      expiresAt: request.expiresAt,
    };
  }
}
