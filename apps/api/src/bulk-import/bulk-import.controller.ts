import { BadRequestException, Body, Controller, Header, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import {
  AiJobResponseDto,
  BulkImportBuildingsRequestDto,
  BulkImportResponseDto,
  BulkImportSuppliersRequestDto,
  ControllerDefine,
} from '@civicozero/shared';
import { BulkImportService } from './bulk-import.service';
import { BulkImportBuildingsService } from './bulk-import-buildings.service';
import { BulkImportSuppliersService } from './bulk-import-suppliers.service';
import { AiOperation } from '../ai/ai-quota.decorator';
import type { AuthenticatedUser } from '../auth/types';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

const MAX_BULK_IMPORT_FILE_SIZE = 20 * 1024 * 1024;
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function requireStudio(req: Request): string {
  const user = req.user as AuthenticatedUser | undefined;
  if (!user?.studioId) {
    throw new BadRequestException({ code: 'STUDIO_REQUIRED', message: 'Studio richiesto' });
  }
  return user.studioId;
}

function sendXlsx(res: Response, buffer: Buffer, filename: string): void {
  res.setHeader('Content-Type', XLSX_MIME);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(buffer.length));
  res.end(buffer);
}

@Controller('bulk-import')
export class BulkImportController {
  constructor(
    private readonly bulkImport: BulkImportService,
    private readonly buildingsBulk: BulkImportBuildingsService,
    private readonly suppliersBulk: BulkImportSuppliersService,
  ) {}

  @AiOperation('bulk_import')
  @ControllerDefine({
    method: 'POST',
    path: 'condomini-mapping',
    summary: 'submit column auto-mapping job for bulk condomini import (multipart with `file` field)',
    roles: ['admin', 'staff'],
    response: AiJobResponseDto,
    responseStatus: 202,
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BULK_IMPORT_FILE_SIZE, files: 1 } }))
  async condominiMapping(@Req() req: Request, @UploadedFile() file: MulterFile | undefined): Promise<AiJobResponseDto> {
    const studioId = requireStudio(req);
    if (!file) {
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'File mancante' });
    }
    const view = await this.bulkImport.submitBulkImportMapping(studioId, file);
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
    path: 'buildings/template',
    summary: 'download xlsx template for bulk buildings import',
    roles: ['admin', 'staff'],
  })
  @Header('Cache-Control', 'no-store')
  buildingsTemplate(@Res() res: Response): void {
    const buf = this.buildingsBulk.generateTemplate();
    sendXlsx(res, buf, 'template-immobili.xlsx');
  }

  @ControllerDefine({
    method: 'POST',
    path: 'buildings',
    summary: 'bulk create buildings from a list of items',
    roles: ['admin', 'staff'],
    request: BulkImportBuildingsRequestDto,
    response: BulkImportResponseDto,
  })
  async createBuildings(
    @Req() req: Request,
    @Body() body: BulkImportBuildingsRequestDto,
  ): Promise<BulkImportResponseDto> {
    const studioId = requireStudio(req);
    return this.buildingsBulk.bulkCreate(studioId, body.items);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'suppliers/template',
    summary: 'download xlsx template for bulk suppliers import',
    roles: ['admin', 'staff'],
  })
  @Header('Cache-Control', 'no-store')
  suppliersTemplate(@Res() res: Response): void {
    const buf = this.suppliersBulk.generateTemplate();
    sendXlsx(res, buf, 'template-fornitori.xlsx');
  }

  @ControllerDefine({
    method: 'POST',
    path: 'suppliers',
    summary: 'bulk create suppliers from a list of items',
    roles: ['admin', 'staff'],
    request: BulkImportSuppliersRequestDto,
    response: BulkImportResponseDto,
  })
  async createSuppliers(
    @Req() req: Request,
    @Body() body: BulkImportSuppliersRequestDto,
  ): Promise<BulkImportResponseDto> {
    const studioId = requireStudio(req);
    return this.suppliersBulk.bulkCreate(studioId, body.items);
  }
}
