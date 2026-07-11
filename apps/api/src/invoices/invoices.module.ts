import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { InvoicesImportService } from './invoices-import.service';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [DocumentsModule],
  controllers: [InvoicesController],
  providers: [InvoicesService, InvoicesImportService],
  exports: [InvoicesService, InvoicesImportService],
})
export class InvoicesModule {}
