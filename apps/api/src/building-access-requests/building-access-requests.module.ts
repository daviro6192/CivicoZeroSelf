import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BuildingAccessRequestsController } from './building-access-requests.controller';
import { BuildingAccessRequestsPublicController } from './building-access-requests.public.controller';
import { BuildingAccessRequestsService } from './building-access-requests.service';
import { BuildingAccessRequestsNotifier } from './building-access-requests.notifier';
import { BuildingAccessTokenService } from './building-access-token.service';
import { CondominiModule } from '../condomini/condomini.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    CondominiModule,
    NotificationsModule,
    EmailModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [BuildingAccessRequestsController, BuildingAccessRequestsPublicController],
  providers: [BuildingAccessRequestsService, BuildingAccessRequestsNotifier, BuildingAccessTokenService],
  exports: [BuildingAccessRequestsService],
})
export class BuildingAccessRequestsModule {}
