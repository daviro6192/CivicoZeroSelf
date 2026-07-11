import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { CuController } from './cu.controller';
import { CuService } from './cu.service';
import { CuPdfService } from './cu.pdf.service';
import { CuSendService } from './cu.send.service';

@Module({
  imports: [EmailModule],
  controllers: [CuController],
  providers: [CuService, CuPdfService, CuSendService],
  exports: [CuService],
})
export class CuModule {}
