import { Module } from '@nestjs/common';
import { StudioController } from './studio.controller';
import { StudioService } from './studio.service';
import { StudioEmailController } from './studio-email.controller';
import { StudioEmailService } from './studio-email.service';
import { CondominiModule } from '../condomini/condomini.module';

@Module({
  imports: [CondominiModule],
  controllers: [StudioController, StudioEmailController],
  providers: [StudioService, StudioEmailService],
  exports: [StudioService, StudioEmailService],
})
export class StudioModule {}
