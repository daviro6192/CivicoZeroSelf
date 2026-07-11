import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import type { TransactionalEmailService } from '../email/transactional-email.service';
import type { AssemblyResponseDto, CreateAssemblyFromDocumentDto, UpdateAssemblyDto } from '@civicozero/shared';
import { ASSEMBLY_FULL_INCLUDE, mapToResponse, AssemblyRecord } from './assemblies.mappers';
import { requireStudio, verifyBuildingOwnership } from './assemblies.access';
import { notifyAssemblyCondomino } from './assemblies.notifications';
import { buildInitialParticipants } from './millesimi-attribution.helpers';
import type { AuthenticatedUser } from '../auth/types';

export function buildAssemblyUpdateData(dto: UpdateAssemblyDto): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (dto.title !== undefined) {
    data.title = dto.title;
  }
  if (dto.date !== undefined) {
    data.date = new Date(dto.date);
  }
  if (dto.time !== undefined) {
    data.time = dto.time;
  }
  if (dto.endTime !== undefined) {
    data.endTime = dto.endTime;
  }
  if (dto.location !== undefined) {
    data.location = dto.location;
  }
  if (dto.firstCall !== undefined) {
    data.firstCall = dto.firstCall ? new Date(dto.firstCall) : null;
  }
  if (dto.secondCall !== undefined) {
    data.secondCall = dto.secondCall ? new Date(dto.secondCall) : null;
  }
  return data;
}

interface CancelNotifyArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  logger: Logger;
  existing: {
    title: string;
    date: Date;
    participants?: Array<{ condominoId: string }> | null;
    building?: { studioId: string } | null;
  };
  assemblyId: string;
}

export async function notifyAssemblyCancellation({
  prisma,
  transactionalEmail,
  logger,
  existing,
  assemblyId,
}: CancelNotifyArgs): Promise<void> {
  const participants = existing.participants ?? [];
  const studioId = existing.building?.studioId ?? null;
  const dateLabel = existing.date.toLocaleDateString('it-IT');
  const title = `Assemblea annullata: ${existing.title}`;
  const body = `L'amministratore ha annullato l'assemblea prevista per il ${dateLabel}. Non e' richiesta alcuna azione da parte tua.`;
  for (const p of participants) {
    try {
      await notifyAssemblyCondomino({
        prisma,
        transactionalEmail,
        assemblyId,
        targetCondominoId: p.condominoId,
        studioId,
        title,
        body,
        templateSlug: 'assembly_cancelled',
      });
    } catch (err) {
      logger.warn(`Cancel notify failed for participant ${p.condominoId}: ${(err as Error).message}`);
    }
  }
}

interface DocAvailabilityArgs {
  prisma: PrismaService;
  documentId: string;
  buildingId: string;
  studioId: string;
}

export async function assertDocumentAvailableForAssembly({
  prisma,
  documentId,
  buildingId,
  studioId,
}: DocAvailabilityArgs): Promise<void> {
  const doc = await prisma.client.document.findUnique({
    where: { id: documentId },
    include: {
      building: { select: { studioId: true } },
      assemblySource: { select: { id: true } },
    },
  });
  if (!doc || !doc.building || doc.building.studioId !== studioId || doc.buildingId !== buildingId) {
    throw new NotFoundException('DOCUMENT_NOT_FOUND');
  }
  if (doc.assemblySource) {
    throw new ConflictException('DOCUMENT_ALREADY_LINKED');
  }
}

export async function createAssemblyFromDocument(
  prisma: PrismaService,
  user: AuthenticatedUser,
  dto: CreateAssemblyFromDocumentDto,
): Promise<AssemblyResponseDto> {
  const studioId = requireStudio(user);
  await verifyBuildingOwnership(prisma, dto.buildingId, studioId);
  await assertDocumentAvailableForAssembly({
    prisma,
    documentId: dto.documentId,
    buildingId: dto.buildingId,
    studioId,
  });
  const { participants: participantsData, totalMillesimi } = await buildInitialParticipants(prisma, dto.buildingId);
  const created = await prisma.client.assembly.create({
    data: {
      title: dto.title,
      type: dto.type,
      status: 'bozza',
      date: new Date(dto.date),
      time: dto.time,
      location: dto.location,
      convocation: dto.convocation ?? null,
      buildingId: dto.buildingId,
      sourceDocumentId: dto.documentId,
      totalMillesimi,
      presentMillesimi: 0,
      quorumRequired: 0,
      quorumReached: false,
      participants: {
        create: participantsData,
      },
      agendaItems: {
        create: dto.agendaItems.map((item, idx) => ({
          title: item.title,
          description: item.description ?? null,
          order: idx,
        })),
      },
    },
    include: ASSEMBLY_FULL_INCLUDE,
  });
  return mapToResponse(created as unknown as AssemblyRecord);
}
