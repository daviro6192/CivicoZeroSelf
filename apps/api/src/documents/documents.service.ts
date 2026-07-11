import { Inject, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { assertNoDuplicateDocument } from './documents.duplicate.helpers';
import { assertOwnership, checkStorageQuota } from './documents.helpers';
import { randomUUID } from 'crypto';
import { DocumentCategory as PrismaDocumentCategory } from '@prisma/client';
import {
  UploadDocumentDto,
  UpdateDocumentDto,
  ListDocumentsQueryDto,
  DocumentResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  RegistroType,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/types';
import { STORAGE_SERVICE, StorageService } from './storage/storage.service';
import { encryptBuffer, decryptBuffer } from './file-crypto';
import { detectAndValidate } from './mime-validator';
import { DocumentRecord, mapToResponse } from './documents.mappers';
import { RegistroEntry } from './documents.pdf.service';
import { buildDocumentListWhere } from './documents.list-where';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const DOCUMENT_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  uploadedBy: { select: { firstName: true, lastName: true, studioId: true } },
  condomino: { select: { user: { select: { firstName: true, lastName: true } } } },
  invoiceSource: { select: { id: true } },
  balanceSheetSource: { select: { id: true } },
  assemblySource: { select: { id: true } },
} as const;

const REGISTRO_CATEGORIES: Record<RegistroType, PrismaDocumentCategory[]> = {
  verbali: [PrismaDocumentCategory.verbale],
  contabilita: [PrismaDocumentCategory.bilancio],
  nomine: [PrismaDocumentCategory.nomina],
};

interface UploadFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype?: string;
}

function buildSecurityFields(dto: {
  expirationDate?: string;
  reminderAdvanceDays?: number;
  recurrenceMonths?: number;
}): { expirationDate: Date | null; reminderAdvanceDays: number | null; recurrenceMonths: number | null } {
  return {
    expirationDate: dto.expirationDate ? new Date(dto.expirationDate) : null,
    reminderAdvanceDays: dto.reminderAdvanceDays ?? null,
    recurrenceMonths: dto.recurrenceMonths ?? null,
  };
}

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async list(
    user: AuthenticatedUser,
    query: ListDocumentsQueryDto,
  ): Promise<PaginatedResponseDto<DocumentResponseDto>> {
    const where = await buildDocumentListWhere(this.prisma, user, query);
    const [items, total] = await Promise.all([
      this.prisma.client.document.findMany({
        where,
        include: DOCUMENT_INCLUDE,
        ...paginateQuery(query),
      }),
      this.prisma.client.document.count({ where }),
    ]);
    const data = (items as unknown as DocumentRecord[]).map((d) => mapToResponse(d));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<DocumentResponseDto>;
  }

  async get(id: string, user: AuthenticatedUser): Promise<DocumentResponseDto> {
    const doc = await this.resolveDocument(id, user);
    return mapToResponse(doc);
  }

  private async verifyBuildingAndCondomino(studioId: string, dto: UploadDocumentDto): Promise<void> {
    if (!dto.buildingId) {
      // studio-wide document: no building to verify
      return;
    }
    const building = await this.prisma.client.building.findUnique({
      where: { id: dto.buildingId },
      select: { id: true, studioId: true, isActive: true },
    });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (dto.condominoId) {
      const condomino = await this.prisma.client.condomino.findUnique({
        where: { id: dto.condominoId },
        select: { buildingId: true },
      });
      if (!condomino || condomino.buildingId !== dto.buildingId) {
        throw new BadRequestException('CONDOMINO_BUILDING_MISMATCH');
      }
    }
  }

  async upload(
    studioId: string,
    uploaderId: string,
    dto: UploadDocumentDto,
    file: UploadFile | undefined,
  ): Promise<DocumentResponseDto> {
    if (!file) {
      throw new BadRequestException('FILE_REQUIRED');
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('FILE_TOO_LARGE');
    }

    const detected = await this.detectMime(file.buffer, { mimetype: file.mimetype, filename: file.originalname });

    await this.verifyBuildingAndCondomino(studioId, dto);
    await checkStorageQuota(this.prisma, studioId, file.size);
    await assertNoDuplicateDocument(this.prisma, dto, file.size);

    const documentId = randomUUID();
    const s3Key = `${studioId}/${documentId}`;
    const aad = `${documentId}:${studioId}`;
    const encrypted = encryptBuffer(file.buffer, aad);

    await this.storage.put(s3Key, encrypted, 'application/octet-stream');

    try {
      const created = await this.prisma.client.document.create({
        data: {
          id: documentId,
          name: dto.name,
          category: dto.category,
          type: detected.mime,
          size: file.size,
          s3Key,
          notes: dto.notes ?? null,
          tags: dto.tags ?? [],
          buildingId: dto.buildingId ?? null,
          uploadedById: uploaderId,
          condominoId: dto.condominoId ?? null,
          ...buildSecurityFields(dto),
        },
        include: DOCUMENT_INCLUDE,
      });
      return mapToResponse(created as unknown as DocumentRecord);
    } catch (err) {
      await this.storage.delete(s3Key).catch(() => undefined);
      throw err;
    }
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateDocumentDto): Promise<DocumentResponseDto> {
    await this.resolveDocument(id, user);
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) {
      data.name = dto.name;
    }
    if (dto.category !== undefined) {
      data.category = dto.category;
    }
    if (dto.notes !== undefined) {
      data.notes = dto.notes;
    }
    if (dto.tags !== undefined) {
      data.tags = dto.tags;
    }
    if (dto.description !== undefined) {
      data.description = dto.description;
    }
    if (dto.expirationDate !== undefined) {
      data.expirationDate = dto.expirationDate ? new Date(dto.expirationDate) : null;
    }
    if (dto.reminderAdvanceDays !== undefined) {
      data.reminderAdvanceDays = dto.reminderAdvanceDays;
    }
    if (dto.recurrenceMonths !== undefined) {
      data.recurrenceMonths = dto.recurrenceMonths;
    }
    const updated = await this.prisma.client.document.update({
      where: { id },
      data,
      include: DOCUMENT_INCLUDE,
    });
    return mapToResponse(updated as unknown as DocumentRecord);
  }

  async resolveForAiAnalyze(
    id: string,
    user: AuthenticatedUser,
  ): Promise<{ doc: DocumentRecord & { s3Key: string }; studioId: string; buffer: Buffer }> {
    const doc = await this.resolveDocument(id, user);
    const studioId = doc.s3Key.split('/')[0];
    if (!studioId) {
      throw new BadRequestException({ code: 'INVALID_STORAGE_KEY', message: 'invalid document storage key' });
    }
    const encrypted = await this.storage.get(doc.s3Key);
    const buffer = decryptBuffer(encrypted, `${id}:${studioId}`);
    return { doc, studioId, buffer };
  }

  async delete(id: string, user: AuthenticatedUser): Promise<void> {
    const doc = await this.resolveDocument(id, user);
    await this.storage.delete(doc.s3Key).catch(() => undefined);
    await this.prisma.client.document.delete({ where: { id } });
  }

  async download(id: string, user: AuthenticatedUser): Promise<{ buffer: Buffer; mimeType: string; name: string }> {
    const doc = await this.resolveDocument(id, user);
    const encrypted = await this.storage.get(doc.s3Key);
    const studioId = doc.s3Key.split('/')[0];
    const aad = studioId ? `${id}:${studioId}` : undefined;
    const buffer = decryptBuffer(encrypted, aad);
    return { buffer, mimeType: doc.type, name: doc.name };
  }

  async downloadForStudio(id: string, studioId: string): Promise<{ buffer: Buffer; mimeType: string; name: string }> {
    const doc = await this.prisma.client.document.findUnique({
      where: { id },
      include: { building: { select: { studioId: true } }, uploadedBy: { select: { studioId: true } } },
    });
    const record = doc as unknown as (DocumentRecord & { s3Key: string }) | null;
    if (!record) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const docStudioId = record.building?.studioId ?? record.uploadedBy?.studioId ?? null;
    if (docStudioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const encrypted = await this.storage.get(record.s3Key);
    const aad = `${id}:${studioId}`;
    const buffer = decryptBuffer(encrypted, aad);
    return { buffer, mimeType: record.type, name: record.name };
  }

  async getRegistroData(
    buildingId: string,
    type: RegistroType,
    studioId: string,
  ): Promise<{ building: { name: string; address: string; city: string; cap: string }; entries: RegistroEntry[] }> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { id: true, name: true, address: true, city: true, cap: true, studioId: true, isActive: true },
    });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const categories = REGISTRO_CATEGORIES[type];
    const docs = await this.prisma.client.document.findMany({
      where: { buildingId, category: { in: categories } },
      include: { uploadedBy: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: 'asc' },
    });

    const entries: RegistroEntry[] = (docs as unknown as DocumentRecord[]).map((d) => ({
      date: d.createdAt,
      name: d.name,
      category: d.category,
      uploaderName: d.uploadedBy ? `${d.uploadedBy.firstName} ${d.uploadedBy.lastName}` : '',
      notes: d.notes,
    }));

    return {
      building: { name: building.name, address: building.address, city: building.city, cap: building.cap },
      entries,
    };
  }

  private async detectMime(
    buffer: Buffer,
    declared: { mimetype?: string; filename?: string },
  ): Promise<{ mime: string }> {
    try {
      return await detectAndValidate(buffer, declared);
    } catch (err) {
      const code = err instanceof Error && err.message === 'MIME_MISMATCH' ? 'MIME_MISMATCH' : 'UNSUPPORTED_FILE_TYPE';
      throw new BadRequestException(code);
    }
  }

  private async resolveDocument(id: string, user: AuthenticatedUser): Promise<DocumentRecord & { s3Key: string }> {
    const doc = await this.prisma.client.document.findUnique({
      where: { id },
      include: DOCUMENT_INCLUDE,
    });
    if (!doc) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await assertOwnership(doc, user, this.prisma);
    return doc as unknown as DocumentRecord & { s3Key: string };
  }
}
