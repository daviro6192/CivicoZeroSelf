import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailService } from './email.service';
import { EmailQueueService } from './email-queue.service';
import { TransactionalEmailService } from './transactional-email.service';
import { EmailSuppressionScheduler } from './email-suppression.scheduler';
import { EmailRetentionScheduler } from './email-retention.scheduler';

@Global()
@Module({
  imports: [NotificationsModule],
  providers: [
    EmailService,
    EmailQueueService,
    TransactionalEmailService,
    EmailSuppressionScheduler,
    EmailRetentionScheduler,
  ],
  exports: [EmailService, EmailQueueService, TransactionalEmailService],
})
export class EmailModule {}
