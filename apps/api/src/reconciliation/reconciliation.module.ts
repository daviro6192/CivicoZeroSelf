import { Module } from '@nestjs/common';
import { AccountingModule } from '../accounting/accounting.module';
import { F24Module } from '../f24/f24.module';
import { ReconciliationController } from './reconciliation.controller';
import { ReconciliationService } from './reconciliation.service';

@Module({
  imports: [AccountingModule, F24Module],
  controllers: [ReconciliationController],
  providers: [ReconciliationService],
  exports: [ReconciliationService],
})
export class ReconciliationModule {}
