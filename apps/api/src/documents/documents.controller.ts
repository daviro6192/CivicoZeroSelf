import {
  Controller,
  Req,
  Res,
  Param,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { Readable } from 'node:stream';
import {
  ControllerDefine,
  UploadDocumentDto,
  UpdateDocumentDto,
  DocumentResponseDto,
  ListDocumentsQueryDto,
  PaginatedResponseDto,
  RegistroQueryDto,
  AiJobResponseDto,
  ExtractEntityRequestDto,
} from '@civicozero/shared';
import { Prisma } from '@prisma/client';
import { DocumentsService, MAX_FILE_SIZE_BYTES } from './documents.service';
import { DocumentsPdfService } from './documents.pdf.service';
import { AuthenticatedUser } from '../auth/types';
import { AiPipelineService } from '../ai/ai-pipeline.service';
import { FileExtractorService } from '../ai/file-extractor.service';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

function getStudioId(req: Request): string {
  const user = getUser(req);
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    private readonly pdfService: DocumentsPdfService,
    private readonly aiPipeline: AiPipelineService,
    private readonly fileExtractor: FileExtractorService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list documents with pagination, search and filters',
    roles: ['admin', 'staff', 'condomino'],
    response: DocumentResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListDocumentsQueryDto,
  ): Promise<PaginatedResponseDto<DocumentResponseDto>> {
    return this.documentsService.list(getUser(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'registro/:buildingId',
    summary: 'export registro art. 1130 n.7 (verbali, contabilita, nomine) as pdf',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [404],
  })
  async exportRegistro(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Query() query: RegistroQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const studioId = getStudioId(req);
    const { building, entries } = await this.documentsService.getRegistroData(buildingId, query.type, studioId);
    const slug = building.name
      .replace(/[";\\:\r\n]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    const filename = `registro-${query.type}-${slug}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    const pdfStream = await this.pdfService.generate(query.type, building, entries, studioId);
    pdfStream.pipe(res);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'upload a document with multipart form data',
    roles: ['admin', 'staff'],
    request: UploadDocumentDto,
    response: DocumentResponseDto,
    errors: [400, 403, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 } }))
  async upload(
    @Req() req: Request,
    @UploadedFile() file: MulterFile | undefined,
    @Body() dto: UploadDocumentDto,
  ): Promise<DocumentResponseDto> {
    const user = getUser(req);
    return this.documentsService.upload(getStudioId(req), user.id, dto, file);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':documentId',
    summary: 'get document metadata',
    roles: ['admin', 'staff', 'condomino'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    response: DocumentResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('documentId') documentId: string): Promise<DocumentResponseDto> {
    return this.documentsService.get(documentId, getUser(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':documentId',
    summary: 'update document metadata',
    roles: ['admin', 'staff'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    request: UpdateDocumentDto,
    response: DocumentResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('documentId') documentId: string,
    @Body() dto: UpdateDocumentDto,
  ): Promise<DocumentResponseDto> {
    return this.documentsService.update(documentId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':documentId',
    summary: 'delete a document and its file',
    roles: ['admin', 'staff'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('documentId') documentId: string): Promise<{ message: string }> {
    await this.documentsService.delete(documentId, getUser(req));
    return { message: 'Document deleted' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':documentId/ai-analyze',
    summary: 'trigger ai analysis on a document, populates description and aiSummary',
    roles: ['admin', 'staff'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    response: AiJobResponseDto,
    responseStatus: 202,
    errors: [400, 404],
  })
  async aiAnalyze(@Req() req: Request, @Param('documentId') documentId: string): Promise<AiJobResponseDto> {
    const { doc, studioId, buffer } = await this.documentsService.resolveForAiAnalyze(documentId, getUser(req));
    const extracted = await this.fileExtractor.extract({ buffer, originalname: doc.name, mimetype: doc.type });
    if (!extracted.text || extracted.text.trim() === '') {
      throw new BadRequestException({ code: 'EMPTY_DOCUMENT', message: 'no text extracted from document' });
    }
    const payload = {
      content: extracted.text,
      warnings: extracted.warnings,
      filename: doc.name,
      documentId,
    };
    const view = await this.aiPipeline.enqueue(
      studioId,
      'document_analysis',
      payload as unknown as Prisma.InputJsonValue,
    );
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

  @ControllerDefine({
    method: 'POST',
    path: ':documentId/extract-entity',
    summary: 'extract structured entity (invoice/balance_sheet/assembly) from a document via ai',
    roles: ['admin', 'staff'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    request: ExtractEntityRequestDto,
    response: AiJobResponseDto,
    responseStatus: 202,
    errors: [400, 403, 404],
  })
  async extractEntity(
    @Req() req: Request,
    @Param('documentId') documentId: string,
    @Body() dto: ExtractEntityRequestDto,
  ): Promise<AiJobResponseDto> {
    const { doc, studioId, buffer } = await this.documentsService.resolveForAiAnalyze(documentId, getUser(req));
    const extracted = await this.fileExtractor.extract({ buffer, originalname: doc.name, mimetype: doc.type });
    if (!extracted.text || extracted.text.trim() === '') {
      throw new BadRequestException({ code: 'EMPTY_DOCUMENT', message: 'no text extracted from document' });
    }
    const view = await this.aiPipeline.submitEntityExtraction(studioId, {
      documentId,
      entityType: dto.entityType,
      content: extracted.text,
      warnings: extracted.warnings,
    });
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

  @ControllerDefine({
    method: 'GET',
    path: ':documentId/download',
    summary: 'download a document streaming the decrypted file',
    roles: ['admin', 'staff', 'condomino'],
    params: { documentId: { type: 'uuid', description: 'document id' } },
    errors: [404],
  })
  async download(@Req() req: Request, @Param('documentId') documentId: string, @Res() res: Response): Promise<void> {
    const { buffer, mimeType, name } = await this.documentsService.download(documentId, getUser(req));
    res.setHeader('Content-Type', mimeType);
    const ascii = name.replace(/[^\x20-\x7E]/g, '_');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    );
    res.setHeader('Content-Length', String(buffer.length));
    Readable.from(buffer).pipe(res);
  }
}
