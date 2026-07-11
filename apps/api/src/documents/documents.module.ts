import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DocumentsPdfService } from './documents.pdf.service';
import { STORAGE_SERVICE } from './storage/storage.service';
import { S3StorageService } from './storage/s3-storage.service';
import { DocumentRemindersScheduler } from './document-reminders.scheduler';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    DocumentsPdfService,
    DocumentRemindersScheduler,
    S3StorageService,
    {
      provide: STORAGE_SERVICE,
      useExisting: S3StorageService,
    },
  ],
  exports: [DocumentsService, STORAGE_SERVICE],
})
export class DocumentsModule {}
