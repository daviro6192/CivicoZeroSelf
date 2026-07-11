import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailModule } from '../email/email.module';
import { DocumentsModule } from '../documents/documents.module';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TicketNotifications } from './tickets.notifications';
import { TicketsAttachmentsController } from './tickets.attachments.controller';
import { TicketsAttachmentsService } from './tickets.attachments.service';

@Module({
  imports: [NotificationsModule, EmailModule, DocumentsModule],
  controllers: [TicketsController, TicketsAttachmentsController],
  providers: [TicketsService, TicketNotifications, TicketsAttachmentsService],
  exports: [TicketsService],
})
export class TicketsModule {}
