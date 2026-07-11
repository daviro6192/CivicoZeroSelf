import { Module } from '@nestjs/common';
import { QuadroAcController } from './quadro-ac.controller';
import { QuadroAcService } from './quadro-ac.service';
import { QuadroAcPdfService } from './quadro-ac.pdf.service';

@Module({
  controllers: [QuadroAcController],
  providers: [QuadroAcService, QuadroAcPdfService],
  exports: [QuadroAcService],
})
export class QuadroAcModule {}
