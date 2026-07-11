import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  AssemblyAttachmentResponseDto,
  AttachAssemblyDocumentDto,
  ListAssemblyAttachmentsQueryDto,
  UpdateAssemblyAttachmentDto,
  UploadDocumentDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveAssembly, requireStudio } from './assemblies.access';

interface UploadFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

interface AttachmentRecord {
  id: string;
  assemblyId: string;
  documentId: string;
  kind: string;
  order: number;
  addedAt: Date;
  document: { name: string; type: string; size: number };
  addedBy: { firstName: string; lastName: string };
}

const ATTACHMENT_INCLUDE = {
  document: { select: { name: true, type: true, size: true } },
  addedBy: { select: { firstName: true, lastName: true } },
} as const;

function mapAttachment(record: AttachmentRecord): AssemblyAttachmentResponseDto {
  return {
    id: record.id,
    assemblyId: record.assemblyId,
    documentId: record.documentId,
    documentName: record.document.name,
    documentMime: record.document.type,
    documentSize: record.document.size,
    kind: record.kind as AssemblyAttachmentResponseDto['kind'],
    order: record.order,
    addedByName: `${record.addedBy.firstName} ${record.addedBy.lastName}`.trim(),
    addedAt: record.addedAt.toISOString(),
  };
}

@Injectable()
export class AssembliesAttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentsService: DocumentsService,
  ) {}

  async list(
    assemblyId: string,
    user: AuthenticatedUser,
    query: ListAssemblyAttachmentsQueryDto,
  ): Promise<AssemblyAttachmentResponseDto[]> {
    await resolveAssembly(this.prisma, assemblyId, user);
    const records = (await this.prisma.client.assemblyAttachment.findMany({
      where: { assemblyId, ...(query.kind ? { kind: query.kind } : {}) },
      include: ATTACHMENT_INCLUDE,
      orderBy: [{ order: 'asc' }, { addedAt: 'asc' }],
    })) as unknown as AttachmentRecord[];
    return records.map(mapAttachment);
  }

  async attachExisting(
    assemblyId: string,
    user: AuthenticatedUser,
    dto: AttachAssemblyDocumentDto,
  ): Promise<AssemblyAttachmentResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    requireStudio(user);

    const document = await this.prisma.client.document.findUnique({
      where: { id: dto.documentId },
      select: { id: true, buildingId: true },
    });
    if (!document) {
      throw new NotFoundException('DOCUMENT_NOT_FOUND');
    }
    if (document.buildingId !== assembly.buildingId) {
      throw new BadRequestException('DOCUMENT_BUILDING_MISMATCH');
    }

    const existing = await this.prisma.client.assemblyAttachment.findUnique({
      where: { assemblyId_documentId: { assemblyId, documentId: dto.documentId } },
    });
    if (existing) {
      throw new BadRequestException('ALREADY_ATTACHED');
    }

    const created = (await this.prisma.client.assemblyAttachment.create({
      data: {
        assemblyId,
        documentId: dto.documentId,
        kind: dto.kind ?? 'altro',
        order: dto.order ?? 0,
        addedById: user.id,
      },
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(created);
  }

  async upload(
    assemblyId: string,
    user: AuthenticatedUser,
    dto: AttachAssemblyDocumentDto & UploadDocumentDto,
    file: UploadFile | undefined,
  ): Promise<AssemblyAttachmentResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    const studioId = requireStudio(user);

    const uploadDto: UploadDocumentDto = {
      name: dto.name,
      category: dto.category,
      buildingId: assembly.buildingId,
      notes: dto.notes,
      tags: dto.tags,
    };
    const document = await this.documentsService.upload(studioId, user.id, uploadDto, file);

    const created = (await this.prisma.client.assemblyAttachment.create({
      data: {
        assemblyId,
        documentId: document.id,
        kind: dto.kind ?? 'altro',
        order: dto.order ?? 0,
        addedById: user.id,
      },
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(created);
  }

  async update(
    assemblyId: string,
    attachmentId: string,
    user: AuthenticatedUser,
    dto: UpdateAssemblyAttachmentDto,
  ): Promise<AssemblyAttachmentResponseDto> {
    await resolveAssembly(this.prisma, assemblyId, user);
    const data: Record<string, unknown> = {};
    if (dto.kind !== undefined) {
      data.kind = dto.kind;
    }
    if (dto.order !== undefined) {
      data.order = dto.order;
    }
    const updated = (await this.prisma.client.assemblyAttachment.update({
      where: { id: attachmentId },
      data,
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(updated);
  }

  async remove(assemblyId: string, attachmentId: string, user: AuthenticatedUser): Promise<void> {
    await resolveAssembly(this.prisma, assemblyId, user);
    await this.prisma.client.assemblyAttachment.delete({ where: { id: attachmentId } });
  }
}
