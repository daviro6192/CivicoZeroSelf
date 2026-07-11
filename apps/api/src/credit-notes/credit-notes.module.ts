import { Module, forwardRef } from '@nestjs/common';
import { CreditNotesController } from './credit-notes.controller';
import { CreditNotesService } from './credit-notes.service';
import { DelinquenciesModule } from '../delinquencies/delinquencies.module';
import { AccountingModule } from '../accounting/accounting.module';

@Module({
  imports: [forwardRef(() => DelinquenciesModule), AccountingModule],
  controllers: [CreditNotesController],
  providers: [CreditNotesService],
  exports: [CreditNotesService],
})
export class CreditNotesModule {}
