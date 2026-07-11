import { Module } from '@nestjs/common';
import { CommunicationsController } from './communications.controller';
import { CommunicationsService } from './communications.service';
import { CommunicationsMessagesService } from './communications.messages.service';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [DocumentsModule],
  controllers: [CommunicationsController],
  providers: [CommunicationsService, CommunicationsMessagesService],
  exports: [CommunicationsService],
})
export class CommunicationsModule {}
