import { Module, forwardRef } from '@nestjs/common';
import { RatesController } from './rates.controller';
import { RatesService } from './rates.service';
import { RatesScheduler } from './rates.scheduler';
import { DelinquenciesModule } from '../delinquencies/delinquencies.module';
import { AccountingModule } from '../accounting/accounting.module';

@Module({
  imports: [forwardRef(() => DelinquenciesModule), AccountingModule],
  controllers: [RatesController],
  providers: [RatesService, RatesScheduler],
  exports: [RatesService],
})
export class RatesModule {}
