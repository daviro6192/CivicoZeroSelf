import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller';
import { JournalController } from './journal.controller';
import { StatementsController } from './statements.controller';
import { AccountsService } from './accounts.service';
import { JournalService } from './journal.service';
import { StatementsService } from './statements.service';

@Module({
  controllers: [AccountsController, JournalController, StatementsController],
  providers: [AccountsService, JournalService, StatementsService],
  exports: [AccountsService, JournalService, StatementsService],
})
export class AccountingModule {}
