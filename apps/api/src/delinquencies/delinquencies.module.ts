import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RatesModule } from '../rates/rates.module';
import { DelinquenciesService } from './delinquencies.service';
import { DelinquenciesController } from './delinquencies.controller';
import { DelinquenciesScheduler } from './delinquencies.scheduler';

@Module({
  imports: [PrismaModule, forwardRef(() => RatesModule)],
  providers: [DelinquenciesService, DelinquenciesScheduler],
  controllers: [DelinquenciesController],
  exports: [DelinquenciesService],
})
export class DelinquenciesModule {}
