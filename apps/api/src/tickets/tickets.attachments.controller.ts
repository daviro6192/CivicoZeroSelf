import { Body, Controller, Param, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { ControllerDefine, TicketMessageAttachmentDto, UploadTicketAttachmentDto } from '@civicozero/shared';
import { TicketsAttachmentsService } from './tickets.attachments.service';
import { TicketsService } from './tickets.service';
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

@Controller('tickets')
export class TicketsAttachmentsController {
  constructor(
    private readonly attachments: TicketsAttachmentsService,
    private readonly tickets: TicketsService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: ':ticketId/messages/:messageId/attachments',
    summary: 'list attachments for a ticket message',
    roles: ['admin', 'staff', 'condomino'],
    params: {
      ticketId: { type: 'uuid', description: 'ticket id' },
      messageId: { type: 'uuid', description: 'ticket message id' },
    },
    response: TicketMessageAttachmentDto,
  })
  async list(@Req() req: Request, @Param('messageId') messageId: string): Promise<TicketMessageAttachmentDto[]> {
    return this.attachments.listForMessage(messageId, getUser(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':ticketId/messages/:messageId/attachments/upload',
    summary: 'upload a file and attach it to a ticket message',
    roles: ['admin', 'staff', 'condomino'],
    params: {
      ticketId: { type: 'uuid', description: 'ticket id' },
      messageId: { type: 'uuid', description: 'ticket message id' },
    },
    request: UploadTicketAttachmentDto,
    response: TicketMessageAttachmentDto,
    errors: [400, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 } }))
  async upload(
    @Req() req: Request,
    @Param('messageId') messageId: string,
    @UploadedFile() file: MulterFile | undefined,
    @Body() dto: UploadTicketAttachmentDto,
  ): Promise<TicketMessageAttachmentDto> {
    return this.attachments.uploadToMessage(messageId, getUser(req), dto, file);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':ticketId/attachments/upload',
    summary: 'upload a file and attach it to the ticket first message (shortcut for ticket creation)',
    roles: ['admin', 'staff', 'condomino'],
    params: { ticketId: { type: 'uuid', description: 'ticket id' } },
    request: UploadTicketAttachmentDto,
    response: TicketMessageAttachmentDto,
    errors: [400, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 } }))
  async uploadToTicket(
    @Req() req: Request,
    @Param('ticketId') ticketId: string,
    @UploadedFile() file: MulterFile | undefined,
    @Body() dto: UploadTicketAttachmentDto,
  ): Promise<TicketMessageAttachmentDto> {
    const user = getUser(req);
    const firstMessageId = await this.tickets.getFirstMessageId(ticketId, user);
    return this.attachments.uploadToMessage(firstMessageId, user, dto, file);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':ticketId/messages/:messageId/attachments/:attachmentId',
    summary: 'remove a ticket message attachment',
    roles: ['admin', 'staff', 'condomino'],
    params: {
      ticketId: { type: 'uuid', description: 'ticket id' },
      messageId: { type: 'uuid', description: 'ticket message id' },
      attachmentId: { type: 'uuid', description: 'attachment id' },
    },
    errors: [403, 404],
  })
  async remove(
    @Req() req: Request,
    @Param('messageId') messageId: string,
    @Param('attachmentId') attachmentId: string,
  ): Promise<{ message: string }> {
    await this.attachments.remove(messageId, attachmentId, getUser(req));
    return { message: 'Attachment removed' };
  }
}
