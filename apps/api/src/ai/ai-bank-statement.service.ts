import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiPipelineService, AiJobView } from './ai-pipeline.service';
import { FileExtractorService } from './file-extractor.service';

interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

const KNOWN_CATEGORIES_LOOKBACK_MONTHS = 6;
const KNOWN_CATEGORIES_LIMIT = 50;

@Injectable()
export class AiBankStatementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pipeline: AiPipelineService,
    private readonly extractor: FileExtractorService,
  ) {}

  async submitBankStatement(studioId: string, buildingId: string, file: UploadedFile): Promise<AiJobView> {
    const building = await this.prisma.client.building.findFirst({
      where: { id: buildingId, studioId },
      select: { id: true },
    });
    if (!building) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    const extracted = await this.extractor.extract(file);
    if (!extracted.text || extracted.text.trim() === '') {
      throw new BadRequestException({
        code: 'EMPTY_FILE',
        message: 'Nessun testo estratto dal file. Riprova con CSV o XLSX.',
      });
    }
    const knownCategories = await this.fetchKnownCategories(studioId);
    const payload = {
      content: extracted.text,
      warnings: extracted.warnings,
      filename: file.originalname,
      buildingId,
      knownCategories,
    };
    return this.pipeline.enqueue(studioId, 'bank_parsing', payload as unknown as Prisma.InputJsonValue);
  }

  private async fetchKnownCategories(studioId: string): Promise<string[]> {
    const since = new Date();
    since.setMonth(since.getMonth() - KNOWN_CATEGORIES_LOOKBACK_MONTHS);
    const rows = await this.prisma.client.transaction.findMany({
      where: { building: { studioId }, isActive: true, createdAt: { gte: since } },
      distinct: ['category'],
      select: { category: true },
      take: KNOWN_CATEGORIES_LIMIT,
    });
    return rows.map((r) => r.category).filter((c) => c.trim() !== '');
  }
}
