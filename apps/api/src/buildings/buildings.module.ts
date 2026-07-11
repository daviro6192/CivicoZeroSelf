import { Module } from '@nestjs/common';
import { BuildingsController } from './buildings.controller';
import { BuildingsService } from './buildings.service';
import { BuildingsBulkImportService } from './buildings-bulk-import.service';
import { DelinquenciesModule } from '../delinquencies/delinquencies.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [DelinquenciesModule, EmailModule],
  controllers: [BuildingsController],
  providers: [BuildingsService, BuildingsBulkImportService],
  exports: [BuildingsService],
})
export class BuildingsModule {}
