import { Module } from '@nestjs/common';
import { BuildingWorksController } from './building-works.controller';
import { BuildingWorksService } from './building-works.service';

@Module({
  controllers: [BuildingWorksController],
  providers: [BuildingWorksService],
  exports: [BuildingWorksService],
})
export class BuildingWorksModule {}
