import { Module } from '@nestjs/common';
import { AnnualReportsController } from './annual-reports.controller';
import { AnnualReportsService } from './annual-reports.service';
import { AnnualReportPdfService } from './annual-reports.pdf.service';

@Module({
  controllers: [AnnualReportsController],
  providers: [AnnualReportsService, AnnualReportPdfService],
  exports: [AnnualReportsService],
})
export class AnnualReportsModule {}
