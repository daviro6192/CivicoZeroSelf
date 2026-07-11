import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { F24Controller } from './f24.controller';
import { F24Service } from './f24.service';
import { F24PdfService } from './f24.pdf.service';
import { F24StateService } from './f24-state.service';
import { F24Scheduler } from './f24.scheduler';

@Module({
  imports: [DocumentsModule, NotificationsModule],
  controllers: [F24Controller],
  providers: [F24Service, F24PdfService, F24StateService, F24Scheduler],
  exports: [F24Service, F24StateService, F24PdfService],
})
export class F24Module {}
