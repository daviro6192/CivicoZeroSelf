import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { STORAGE_SERVICE, StorageService } from '../documents/storage/storage.service';
import { AssembliesPdfService } from './assemblies.pdf.service';
import { AssembliesDocumentsService } from './assemblies.documents.service';
import { archiveAssemblyPdf } from './assemblies.archive.helpers';
import type { AssemblyRecord } from './assemblies.mappers';

@Injectable()
export class AssembliesArchiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdfService: AssembliesPdfService,
    private readonly documentsService: AssembliesDocumentsService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async archiveMinutesOnComplete(assemblyId: string, uploaderId: string): Promise<void> {
    const assembly = await this.prisma.client.assembly.findUnique({
      where: { id: assemblyId },
      include: {
        building: {
          select: {
            studioId: true,
            name: true,
            address: true,
            city: true,
            cap: true,
            studio: { select: { name: true } },
          },
        },
        participants: {
          include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
          orderBy: [{ condomino: { createdAt: 'asc' } }, { condomino: { id: 'asc' } }],
        },
        resolutions: true,
        agendaItems: true,
      },
    });
    if (!assembly) {
      return;
    }
    const ctx = this.documentsService.formatContextPublic(assembly.building);
    const data = await this.documentsService.buildMinutesDataPublic(assembly as unknown as AssemblyRecord);
    const buffer = await this.pdfService.generateMinutesBuffer(ctx.studio, ctx.building, data, assemblyId);
    const datePart = new Date(assembly.date).toISOString().slice(0, 10);
    await archiveAssemblyPdf({
      prisma: this.prisma,
      storage: this.storage,
      assemblyId,
      buildingId: assembly.buildingId,
      studioId: assembly.building.studioId,
      uploaderId,
      buffer,
      name: `Verbale ${assembly.title} - ${datePart}`,
      category: 'verbale',
      kind: 'post',
    });
  }
}
