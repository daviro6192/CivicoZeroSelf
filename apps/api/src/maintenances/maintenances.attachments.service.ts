import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import {
  MaintenanceAttachmentResponseDto,
  AttachMaintenanceDocumentDto,
  UpdateMaintenanceAttachmentDto,
  UploadDocumentDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';

interface UploadFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

interface AttachmentRecord {
  id: string;
  maintenanceId: string;
  documentId: string;
  type: string;
  addedAt: Date;
  document: { name: string; type: string; size: number };
  addedBy: { firstName: string; lastName: string };
}

const ATTACHMENT_INCLUDE = {
  document: { select: { name: true, type: true, size: true } },
  addedBy: { select: { firstName: true, lastName: true } },
} as const;

function mapAttachment(record: AttachmentRecord): MaintenanceAttachmentResponseDto {
  return {
    id: record.id,
    maintenanceId: record.maintenanceId,
    documentId: record.documentId,
    documentName: record.document.name,
    documentMime: record.document.type,
    documentSize: record.document.size,
    type: record.type as MaintenanceAttachmentResponseDto['type'],
    addedByName: `${record.addedBy.firstName} ${record.addedBy.lastName}`.trim(),
    addedAt: record.addedAt.toISOString(),
  };
}

@Injectable()
export class MaintenancesAttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentsService: DocumentsService,
  ) {}

  private async resolveMaintenance(
    maintenanceId: string,
    user: AuthenticatedUser,
  ): Promise<{ id: string; buildingId: string; building: { studioId: string } }> {
    const maintenance = await this.prisma.client.maintenance.findUnique({
      where: { id: maintenanceId },
      select: { id: true, buildingId: true, building: { select: { studioId: true } } },
    });
    if (!maintenance) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (user.role === 'condomino') {
      const condomino = await resolveOwnCondomino(this.prisma, user);
      if (!condomino || condomino.buildingId !== maintenance.buildingId) {
        throw new ForbiddenException('NOT_OWN_BUILDING');
      }
      return maintenance;
    }
    if (user.studioId !== maintenance.building.studioId) {
      throw new ForbiddenException('NOT_OWN_STUDIO');
    }
    return maintenance;
  }

  private requireStudio(user: AuthenticatedUser): string {
    if (!user.studioId) {
      throw new ForbiddenException('NO_STUDIO');
    }
    return user.studioId;
  }

  async list(maintenanceId: string, user: AuthenticatedUser): Promise<MaintenanceAttachmentResponseDto[]> {
    await this.resolveMaintenance(maintenanceId, user);
    const records = (await this.prisma.client.maintenanceAttachment.findMany({
      where: { maintenanceId },
      include: ATTACHMENT_INCLUDE,
      orderBy: { addedAt: 'asc' },
    })) as unknown as AttachmentRecord[];
    return records.map(mapAttachment);
  }

  async attachExisting(
    maintenanceId: string,
    user: AuthenticatedUser,
    dto: AttachMaintenanceDocumentDto,
  ): Promise<MaintenanceAttachmentResponseDto> {
    const maintenance = await this.resolveMaintenance(maintenanceId, user);
    this.requireStudio(user);
    const document = await this.prisma.client.document.findUnique({
      where: { id: dto.documentId },
      select: { id: true, buildingId: true },
    });
    if (!document) {
      throw new NotFoundException('DOCUMENT_NOT_FOUND');
    }
    if (document.buildingId !== maintenance.buildingId) {
      throw new BadRequestException('DOCUMENT_BUILDING_MISMATCH');
    }
    const existing = await this.prisma.client.maintenanceAttachment.findUnique({
      where: { maintenanceId_documentId: { maintenanceId, documentId: dto.documentId } },
    });
    if (existing) {
      throw new BadRequestException('ALREADY_ATTACHED');
    }
    const created = (await this.prisma.client.maintenanceAttachment.create({
      data: {
        maintenanceId,
        documentId: dto.documentId,
        type: dto.type ?? 'altro',
        addedById: user.id,
      },
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(created);
  }

  async upload(
    maintenanceId: string,
    user: AuthenticatedUser,
    dto: AttachMaintenanceDocumentDto & UploadDocumentDto,
    file: UploadFile | undefined,
  ): Promise<MaintenanceAttachmentResponseDto> {
    const maintenance = await this.resolveMaintenance(maintenanceId, user);
    const studioId = this.requireStudio(user);
    const uploadDto: UploadDocumentDto = {
      name: dto.name,
      category: dto.category,
      buildingId: maintenance.buildingId,
      notes: dto.notes,
      tags: dto.tags,
    };
    const document = await this.documentsService.upload(studioId, user.id, uploadDto, file);
    const created = (await this.prisma.client.maintenanceAttachment.create({
      data: {
        maintenanceId,
        documentId: document.id,
        type: dto.type ?? 'altro',
        addedById: user.id,
      },
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(created);
  }

  async update(
    maintenanceId: string,
    attachmentId: string,
    user: AuthenticatedUser,
    dto: UpdateMaintenanceAttachmentDto,
  ): Promise<MaintenanceAttachmentResponseDto> {
    await this.resolveMaintenance(maintenanceId, user);
    const data: Record<string, unknown> = {};
    if (dto.type !== undefined) {
      data.type = dto.type;
    }
    const updated = (await this.prisma.client.maintenanceAttachment.update({
      where: { id: attachmentId },
      data,
      include: ATTACHMENT_INCLUDE,
    })) as unknown as AttachmentRecord;
    return mapAttachment(updated);
  }

  async remove(maintenanceId: string, attachmentId: string, user: AuthenticatedUser): Promise<void> {
    await this.resolveMaintenance(maintenanceId, user);
    await this.prisma.client.maintenanceAttachment.delete({ where: { id: attachmentId } });
  }
}
