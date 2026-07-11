import { Module } from '@nestjs/common';
import { GdprController, GdprAdminController } from './gdpr.controller';
import { GdprService } from './gdpr.service';
import { DataAccessInterceptor } from './data-access.interceptor';

@Module({
  controllers: [GdprController, GdprAdminController],
  providers: [GdprService, DataAccessInterceptor],
  exports: [GdprService, DataAccessInterceptor],
})
export class GdprModule {}
