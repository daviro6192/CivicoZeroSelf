import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { UnsubscribeTokenService } from './unsubscribe-token.service';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, UnsubscribeTokenService],
  exports: [NotificationsService, UnsubscribeTokenService],
})
export class NotificationsModule {}
