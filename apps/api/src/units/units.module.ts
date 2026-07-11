import { Module } from '@nestjs/common';
import { UnitsController } from './units.controller';
import { UnitsService } from './units.service';
import { UnitsTransferService } from './units.transfer.service';
import { UnitsImportService } from './units-import.service';

@Module({
  controllers: [UnitsController],
  providers: [UnitsService, UnitsTransferService, UnitsImportService],
  exports: [UnitsService],
})
export class UnitsModule {}
