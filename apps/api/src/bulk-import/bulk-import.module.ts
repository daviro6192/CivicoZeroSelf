import { Module } from '@nestjs/common';
import { BulkImportController } from './bulk-import.controller';
import { BulkImportService } from './bulk-import.service';
import { BulkImportBuildingsService } from './bulk-import-buildings.service';
import { BulkImportSuppliersService } from './bulk-import-suppliers.service';

@Module({
  controllers: [BulkImportController],
  providers: [BulkImportService, BulkImportBuildingsService, BulkImportSuppliersService],
  exports: [BulkImportService, BulkImportBuildingsService, BulkImportSuppliersService],
})
export class BulkImportModule {}
