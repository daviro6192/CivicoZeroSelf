import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import {
  CreateLegalDocumentDto,
  UpdateLegalDocumentDto,
  ListLegalDocumentsQueryDto,
  paginateQuery,
  buildPaginationMeta,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LegalService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListLegalDocumentsQueryDto): Promise<PaginatedResponseDto<Record<string, unknown>>> {
    const where: Record<string, unknown> = {};
    if (query.type) {
      where.type = query.type;
    }

    const [docs, total] = await Promise.all([
      this.prisma.client.legalDocument.findMany({
        where,
        ...paginateQuery(query),
      }),
      this.prisma.client.legalDocument.count({ where }),
    ]);

    return {
      data: docs as unknown as Record<string, unknown>[],
      meta: buildPaginationMeta(total, query),
    };
  }

  async getLatest(type: string): Promise<Record<string, unknown>> {
    const doc = await this.prisma.client.legalDocument.findFirst({
      where: { type: type as 'privacy_policy' | 'terms_of_service' | 'cookie_policy' },
      orderBy: { publishedAt: 'desc' },
    });
    if (!doc) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return doc as unknown as Record<string, unknown>;
  }

  async get(id: string): Promise<Record<string, unknown>> {
    const doc = await this.prisma.client.legalDocument.findUnique({ where: { id } });
    if (!doc) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return doc as unknown as Record<string, unknown>;
  }

  async create(dto: CreateLegalDocumentDto): Promise<Record<string, unknown>> {
    const existing = await this.prisma.client.legalDocument.findUnique({
      where: { type_version: { type: dto.type, version: dto.version } },
    });
    if (existing) {
      throw new ConflictException('DUPLICATE_ENTRY');
    }

    return this.prisma.client.legalDocument.create({
      data: {
        type: dto.type,
        version: dto.version,
        content: dto.content,
        publishedAt: new Date(),
      },
    }) as unknown as Promise<Record<string, unknown>>;
  }

  async update(id: string, dto: UpdateLegalDocumentDto): Promise<Record<string, unknown>> {
    const doc = await this.prisma.client.legalDocument.findUnique({ where: { id } });
    if (!doc) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    return this.prisma.client.legalDocument.update({
      where: { id },
      data: {
        content: dto.content,
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : undefined,
      },
    }) as unknown as Promise<Record<string, unknown>>;
  }

  async delete(id: string): Promise<void> {
    const doc = await this.prisma.client.legalDocument.findUnique({ where: { id } });
    if (!doc) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    await this.prisma.client.legalDocument.delete({ where: { id } });
  }
}
