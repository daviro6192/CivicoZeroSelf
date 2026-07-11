import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AiPipelineService, AiJobView } from '../ai/ai-pipeline.service';
import { FileExtractorService } from '../ai/file-extractor.service';
import { parseHeadersAndSamples } from './bulk-import.helpers';

interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

@Injectable()
export class BulkImportService {
  constructor(
    private readonly pipeline: AiPipelineService,
    private readonly extractor: FileExtractorService,
  ) {}

  async submitBulkImportMapping(studioId: string, file: UploadedFile): Promise<AiJobView> {
    const extracted = await this.extractor.extract(file);
    const { headers, sampleRows } = parseHeadersAndSamples(extracted.text);
    if (headers.length === 0) {
      throw new BadRequestException({ code: 'EMPTY_FILE', message: 'Nessuna colonna rilevata nel file' });
    }
    const payload = {
      headers,
      sampleRows,
      filename: file.originalname,
      warnings: extracted.warnings,
    };
    return this.pipeline.enqueue(studioId, 'bulk_import', payload as unknown as Prisma.InputJsonValue);
  }
}
