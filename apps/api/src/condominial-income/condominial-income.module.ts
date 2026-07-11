import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { CondominialIncomeController } from './condominial-income.controller';
import { CondominialIncomeService } from './condominial-income.service';
import { CondominialIncomePdfService } from './condominial-income.pdf.service';
import { CondominialIncomeSendService } from './condominial-income.send.service';

@Module({
  imports: [EmailModule],
  controllers: [CondominialIncomeController],
  providers: [CondominialIncomeService, CondominialIncomePdfService, CondominialIncomeSendService],
})
export class CondominialIncomeModule {}
