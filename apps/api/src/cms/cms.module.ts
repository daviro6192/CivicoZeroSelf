import { Module } from '@nestjs/common';
import { CmsController } from './cms.controller';
import { SanityService } from './sanity.service';
import { WebhookService } from './webhook.service';

@Module({
  controllers: [CmsController],
  providers: [SanityService, WebhookService],
  exports: [SanityService],
})
export class CmsModule {}
