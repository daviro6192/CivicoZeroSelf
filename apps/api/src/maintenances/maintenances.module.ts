import { Module } from '@nestjs/common';
import { MaintenancesController } from './maintenances.controller';
import { MaintenancesService } from './maintenances.service';
import { MaintenancesAttachmentsController } from './maintenances.attachments.controller';
import { MaintenancesAttachmentsService } from './maintenances.attachments.service';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [DocumentsModule],
  controllers: [MaintenancesController, MaintenancesAttachmentsController],
  providers: [MaintenancesService, MaintenancesAttachmentsService],
  exports: [MaintenancesService],
})
export class MaintenancesModule {}
