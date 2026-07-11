import { Controller, Req, Param, Body, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import {
  ControllerDefine,
  MaintenanceAttachmentResponseDto,
  AttachMaintenanceDocumentDto,
  UpdateMaintenanceAttachmentDto,
  UploadDocumentDto,
} from '@civicozero/shared';
import { MaintenancesAttachmentsService } from './maintenances.attachments.service';
import { AuthenticatedUser } from '../auth/types';
import { MAX_FILE_SIZE_BYTES } from '../documents/documents.service';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@Controller('maintenances/:maintenanceId/attachments')
export class MaintenancesAttachmentsController {
  constructor(private readonly service: MaintenancesAttachmentsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list attachments for a maintenance',
    roles: ['admin', 'staff', 'condomino'],
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    response: MaintenanceAttachmentResponseDto,
  })
  async list(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
  ): Promise<MaintenanceAttachmentResponseDto[]> {
    return this.service.list(maintenanceId, getUser(req));
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'attach an existing document from the building documentale',
    roles: ['admin', 'staff'],
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    request: AttachMaintenanceDocumentDto,
    response: MaintenanceAttachmentResponseDto,
    errors: [400, 404],
  })
  async attach(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
    @Body() dto: AttachMaintenanceDocumentDto,
  ): Promise<MaintenanceAttachmentResponseDto> {
    return this.service.attachExisting(maintenanceId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'upload',
    summary: 'upload a new document and attach it to the maintenance',
    roles: ['admin', 'staff'],
    params: { maintenanceId: { type: 'uuid', description: 'maintenance id' } },
    request: UploadDocumentDto,
    response: MaintenanceAttachmentResponseDto,
    errors: [400, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 } }))
  async upload(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
    @UploadedFile() file: MulterFile | undefined,
    @Body() dto: AttachMaintenanceDocumentDto & UploadDocumentDto,
  ): Promise<MaintenanceAttachmentResponseDto> {
    return this.service.upload(maintenanceId, getUser(req), dto, file);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':attachmentId',
    summary: 'update type of an attachment',
    roles: ['admin', 'staff'],
    params: {
      maintenanceId: { type: 'uuid', description: 'maintenance id' },
      attachmentId: { type: 'uuid', description: 'attachment id' },
    },
    request: UpdateMaintenanceAttachmentDto,
    response: MaintenanceAttachmentResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
    @Param('attachmentId') attachmentId: string,
    @Body() dto: UpdateMaintenanceAttachmentDto,
  ): Promise<MaintenanceAttachmentResponseDto> {
    return this.service.update(maintenanceId, attachmentId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':attachmentId',
    summary: 'detach a document from the maintenance',
    roles: ['admin', 'staff'],
    params: {
      maintenanceId: { type: 'uuid', description: 'maintenance id' },
      attachmentId: { type: 'uuid', description: 'attachment id' },
    },
    errors: [404],
  })
  async remove(
    @Req() req: Request,
    @Param('maintenanceId') maintenanceId: string,
    @Param('attachmentId') attachmentId: string,
  ): Promise<{ message: string }> {
    await this.service.remove(maintenanceId, attachmentId, getUser(req));
    return { message: 'Attachment removed' };
  }
}
