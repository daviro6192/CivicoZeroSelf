import { Module } from '@nestjs/common';
import { BalanceSheetsController } from './balance-sheets.controller';
import { BalanceSheetsService } from './balance-sheets.service';

@Module({
  controllers: [BalanceSheetsController],
  providers: [BalanceSheetsService],
  exports: [BalanceSheetsService],
})
export class BalanceSheetsModule {}
