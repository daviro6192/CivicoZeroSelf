import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { Readable } from 'node:stream';
import { renderToBuffer } from '@react-pdf/renderer';
import { AssemblyConvocationDocument, type ConvocationData } from '../pdf-react/assembly-pdf';
import { AssemblyMinutesDocument, type MinutesData } from '../pdf-react/assembly-minutes-pdf';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { mergePdfWithAttachments, type AttachmentInput } from './assemblies.pdf.merge';

interface StudioData {
  name: string;
}

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
}

export type { ConvocationData, MinutesData, AttachmentInput };

@Injectable()
export class AssembliesPdfService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentsService: DocumentsService,
  ) {}

  async generateConvocationBuffer(studio: StudioData, building: BuildingData, data: ConvocationData): Promise<Buffer> {
    const element = createElement(AssemblyConvocationDocument, { studio, building, data });
    return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  }

  async generateConvocation(studio: StudioData, building: BuildingData, data: ConvocationData): Promise<Readable> {
    return Readable.from(await this.generateConvocationBuffer(studio, building, data));
  }

  async generateMinutesBuffer(
    studio: StudioData,
    building: BuildingData,
    data: MinutesData,
    assemblyId?: string,
  ): Promise<Buffer> {
    const element = createElement(AssemblyMinutesDocument, { studio, building, data });
    const baseBuffer = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
    const attachments = assemblyId ? await this.loadAttachments(assemblyId) : [];
    return mergePdfWithAttachments(baseBuffer, attachments);
  }

  async generateMinutes(
    studio: StudioData,
    building: BuildingData,
    data: MinutesData,
    assemblyId?: string,
  ): Promise<Readable> {
    return Readable.from(await this.generateMinutesBuffer(studio, building, data, assemblyId));
  }

  private async loadAttachments(assemblyId: string): Promise<AttachmentInput[]> {
    const records = await this.prisma.client.assemblyAttachment.findMany({
      // exclude generated minutes (category 'verbale'): a verbale must never be appended inside
      // another verbale, otherwise every regeneration nests the previous one (duplicated pages)
      where: {
        assemblyId,
        kind: { in: ['post', 'verbale_firmato', 'altro'] },
        document: { category: { not: 'verbale' } },
      },
      orderBy: [{ kind: 'asc' }, { order: 'asc' }, { addedAt: 'asc' }],
      include: { document: { select: { id: true, building: { select: { studioId: true } } } } },
    });
    const out: AttachmentInput[] = [];
    for (const r of records) {
      try {
        if (!r.document.building) {
          continue;
        }
        const { buffer, mimeType, name } = await this.documentsService.downloadForStudio(
          r.document.id,
          r.document.building.studioId,
        );
        out.push({ name, mimeType, buffer });
      } catch {
        // skip missing or undecryptable attachments — verbale still issued
      }
    }
    return out;
  }
}
