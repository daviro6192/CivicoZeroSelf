import { Module } from '@nestjs/common';
import { CondominiController } from './condomini.controller';
import { CondominiService } from './condomini.service';
import { CondominiPdfService } from './condomini.pdf.service';
import { CondominiScheduler } from './condomini.scheduler';

@Module({
  controllers: [CondominiController],
  providers: [CondominiService, CondominiPdfService, CondominiScheduler],
  exports: [CondominiService],
})
export class CondominiModule {}
