import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Inject,
  Param,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { AiJobResponseDto, AiSummarizeBalanceRequestDto, ControllerDefine } from '@civicozero/shared';
import { AiPipelineService, AiJobView } from './ai-pipeline.service';
import { AiBalanceSummaryService } from './ai-balance-summary.service';
import { AiBankStatementService } from './ai-bank-statement.service';
import { FileExtractorService } from './file-extractor.service';
import { AiOperation } from './ai-quota.decorator';
import type { AuthenticatedUser } from '../auth/types';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

const MAX_AI_FILE_SIZE = 20 * 1024 * 1024;

function toResponse(view: AiJobView): AiJobResponseDto {
  return {
    jobId: view.jobId,
    status: view.status,
    progress: view.progress,
    step: view.step ?? undefined,
    operationType: view.operationType,
    result: (view.result as Record<string, unknown> | null) ?? undefined,
    error: view.error ?? undefined,
    createdAt: view.createdAt.toISOString(),
    completedAt: view.completedAt?.toISOString(),
  };
}

@Controller('ai')
export class AiJobsController {
  @Inject(AiBankStatementService)
  private readonly bankStatement!: AiBankStatementService;

  constructor(
    private readonly pipeline: AiPipelineService,
    private readonly extractor: FileExtractorService,
    private readonly balanceSummary: AiBalanceSummaryService,
  ) {}

  @AiOperation('document_analysis')
  @ControllerDefine({
    method: 'POST',
    path: 'analyze-document',
    summary: 'submit a document analysis job (multipart/form-data with `file` field)',
    roles: ['admin', 'staff'],
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_AI_FILE_SIZE, files: 1 } }))
  async analyzeDocument(@Req() req: Request, @UploadedFile() file: MulterFile | undefined): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!file) {
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'File mancante' });
    }
    const extracted = await this.extractor.extract(file);
    const view = await this.pipeline.submitAnalyzeDocument(studioId, {
      content: extracted.text,
      warnings: extracted.warnings,
      filename: file.originalname,
      images: extracted.images,
    });
    return toResponse(view);
  }

  @AiOperation('balance_summary')
  @ControllerDefine({
    method: 'POST',
    path: 'summarize-balance',
    summary: 'submit a balance sheet (consuntivo) summary job',
    roles: ['admin', 'staff'],
    request: AiSummarizeBalanceRequestDto,
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  async summarizeBalance(@Req() req: Request, @Body() body: AiSummarizeBalanceRequestDto): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!body.buildingId || !body.balanceSheetId) {
      throw new BadRequestException({ code: 'INVALID_REQUEST', message: 'buildingId e balanceSheetId richiesti' });
    }
    const view = await this.balanceSummary.submitBalanceSummary(studioId, {
      buildingId: body.buildingId,
      balanceSheetId: body.balanceSheetId,
      force: body.force,
    });
    return toResponse(view);
  }

  @AiOperation('preventivo_summary')
  @ControllerDefine({
    method: 'POST',
    path: 'summarize-preventivo',
    summary: 'submit a preventivo summary job',
    roles: ['admin', 'staff'],
    request: AiSummarizeBalanceRequestDto,
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  async summarizePreventivo(
    @Req() req: Request,
    @Body() body: AiSummarizeBalanceRequestDto,
  ): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!body.buildingId || !body.balanceSheetId) {
      throw new BadRequestException({ code: 'INVALID_REQUEST', message: 'buildingId e balanceSheetId richiesti' });
    }
    const view = await this.balanceSummary.submitPreventivoSummary(studioId, {
      buildingId: body.buildingId,
      balanceSheetId: body.balanceSheetId,
      force: body.force,
    });
    return toResponse(view);
  }

  @AiOperation('bank_parsing')
  @ControllerDefine({
    method: 'POST',
    path: 'parse-bank-statement',
    summary: 'submit a bank statement parsing + categorization job (multipart with `file` field, ?buildingId)',
    roles: ['admin', 'staff'],
    query: { buildingId: { type: 'uuid', description: 'building id the statement belongs to' } },
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_AI_FILE_SIZE, files: 1 } }))
  async parseBankStatement(
    @Req() req: Request,
    @Query('buildingId') buildingId: string | undefined,
    @UploadedFile() file: MulterFile | undefined,
  ): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!file) {
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'File mancante' });
    }
    if (!buildingId) {
      throw new BadRequestException({ code: 'BUILDING_REQUIRED', message: 'buildingId richiesto' });
    }
    const view = await this.bankStatement.submitBankStatement(studioId, buildingId, file);
    return toResponse(view);
  }

  @AiOperation('balance_import')
  @ControllerDefine({
    method: 'POST',
    path: 'import-balance-sheet',
    summary: 'submit a balance sheet extraction job from pdf/image (multipart with file, ?buildingId)',
    roles: ['admin', 'staff'],
    query: { buildingId: { type: 'uuid', description: 'building id' } },
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_AI_FILE_SIZE, files: 1 } }))
  async importBalanceSheet(
    @Req() req: Request,
    @Query('buildingId') buildingId: string | undefined,
    @UploadedFile() file: MulterFile | undefined,
  ): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!file) {
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'File mancante' });
    }
    if (!buildingId) {
      throw new BadRequestException({ code: 'BUILDING_REQUIRED', message: 'buildingId richiesto' });
    }
    const extracted = await this.extractor.extract(file);
    if (!extracted.images || extracted.images.length === 0) {
      throw new BadRequestException({
        code: 'NO_VISION_CONTENT',
        message: "Documento senza immagini analizzabili. Per i bilanci serve un PDF scannerizzato o un'immagine.",
      });
    }
    const view = await this.pipeline.submitBalanceImport(studioId, {
      buildingId,
      images: extracted.images,
      warnings: extracted.warnings,
      filename: file.originalname,
    });
    return toResponse(view);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'jobs/:jobId',
    summary: 'poll ai job status',
    roles: ['admin', 'staff'],
    response: AiJobResponseDto,
  })
  async getJob(@Req() req: Request, @Param('jobId') jobId: string): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    const view = await this.pipeline.getJob(jobId, studioId);
    return toResponse(view);
  }
}

function requireStudio(req: Request): string {
  const user = req.user as AuthenticatedUser | undefined;
  if (!user?.studioId) {
    throw new ForbiddenException('NO_STUDIO');
  }
  return user.studioId;
}
