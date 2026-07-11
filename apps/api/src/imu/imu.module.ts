import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { F24Module } from '../f24/f24.module';
import { ImuController } from './imu.controller';
import { ImuService } from './imu.service';

@Module({
  imports: [DocumentsModule, F24Module],
  controllers: [ImuController],
  providers: [ImuService],
})
export class ImuModule {}
