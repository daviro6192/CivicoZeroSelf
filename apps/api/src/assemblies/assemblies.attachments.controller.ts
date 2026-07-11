import { Controller, Req, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import {
  ControllerDefine,
  AssemblyAttachmentResponseDto,
  AttachAssemblyDocumentDto,
  ListAssemblyAttachmentsQueryDto,
  UpdateAssemblyAttachmentDto,
  UploadDocumentDto,
} from '@civicozero/shared';
import { AssembliesAttachmentsService } from './assemblies.attachments.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';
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

@PlanFeature('moduleAssemblies')
@Controller('assemblies/:assemblyId/attachments')
export class AssembliesAttachmentsController {
  constructor(private readonly service: AssembliesAttachmentsService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list attachments for an assembly',
    roles: ['admin', 'staff', 'condomino'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    response: AssemblyAttachmentResponseDto,
  })
  async list(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Query() query: ListAssemblyAttachmentsQueryDto,
  ): Promise<AssemblyAttachmentResponseDto[]> {
    return this.service.list(assemblyId, getUser(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'attach an existing document from the building documentale',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: AttachAssemblyDocumentDto,
    response: AssemblyAttachmentResponseDto,
    errors: [400, 404],
  })
  async attach(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: AttachAssemblyDocumentDto,
  ): Promise<AssemblyAttachmentResponseDto> {
    return this.service.attachExisting(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'upload',
    summary: 'upload a new document and attach it to the assembly',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: UploadDocumentDto,
    response: AssemblyAttachmentResponseDto,
    errors: [400, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 } }))
  async upload(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @UploadedFile() file: MulterFile | undefined,
    @Body() dto: AttachAssemblyDocumentDto & UploadDocumentDto,
  ): Promise<AssemblyAttachmentResponseDto> {
    return this.service.upload(assemblyId, getUser(req), dto, file);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':attachmentId',
    summary: 'update kind or order of an attachment',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      attachmentId: { type: 'uuid', description: 'attachment id' },
    },
    request: UpdateAssemblyAttachmentDto,
    response: AssemblyAttachmentResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('attachmentId') attachmentId: string,
    @Body() dto: UpdateAssemblyAttachmentDto,
  ): Promise<AssemblyAttachmentResponseDto> {
    return this.service.update(assemblyId, attachmentId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':attachmentId',
    summary: 'detach a document from the assembly',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      attachmentId: { type: 'uuid', description: 'attachment id' },
    },
    errors: [404],
  })
  async remove(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('attachmentId') attachmentId: string,
  ): Promise<{ message: string }> {
    await this.service.remove(assemblyId, attachmentId, getUser(req));
    return { message: 'Attachment removed' };
  }
}
