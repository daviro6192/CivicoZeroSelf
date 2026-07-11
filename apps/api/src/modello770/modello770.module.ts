import { Module } from '@nestjs/common';
import { Modello770Controller } from './modello770.controller';
import { Modello770Service } from './modello770.service';

@Module({
  controllers: [Modello770Controller],
  providers: [Modello770Service],
  exports: [Modello770Service],
})
export class Modello770Module {}
