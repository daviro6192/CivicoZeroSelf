import { Global, Module } from '@nestjs/common';
import { AiQuotaService } from './ai-quota.service';
import { AiUsageController } from './ai-usage.controller';
import { OpenRouterClient } from './openrouter.client';
import { AiPipelineService } from './ai-pipeline.service';
import { AiJobsController } from './ai-jobs.controller';
import { AiAnonymizerService } from './ai-anonymizer.service';
import { FileExtractorService } from './file-extractor.service';
import { AiPricingService } from './ai-pricing.service';
import { AiQuotaGuard } from './ai-quota.guard';
import { AiBalanceSummaryService } from './ai-balance-summary.service';
import { AiBankStatementService } from './ai-bank-statement.service';
import { AiConfigService } from './ai-config.service';

@Global()
@Module({
  controllers: [AiUsageController, AiJobsController],
  providers: [
    AiQuotaService,
    OpenRouterClient,
    AiPipelineService,
    AiAnonymizerService,
    FileExtractorService,
    AiPricingService,
    AiQuotaGuard,
    AiBalanceSummaryService,
    AiBankStatementService,
    AiConfigService,
  ],
  exports: [
    AiQuotaService,
    AiPipelineService,
    AiAnonymizerService,
    FileExtractorService,
    AiPricingService,
    AiQuotaGuard,
    AiBalanceSummaryService,
    AiBankStatementService,
    AiConfigService,
    OpenRouterClient,
  ],
})
export class AiModule {}
