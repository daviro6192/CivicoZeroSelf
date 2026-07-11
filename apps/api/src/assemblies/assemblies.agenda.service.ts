import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import {
  AssemblyAgendaItemResponseDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  SuggestedAgendaItemDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { AuthenticatedUser } from '../auth/types';
import { mapAgendaItem, AgendaItemRecord } from './assemblies.mappers';
import { resolveAssembly } from './assemblies.access';
import { notifyAgendaChanged } from './assemblies.notifications';

function touchesContent(dto: UpdateAgendaItemDto): boolean {
  return (
    dto.title !== undefined || dto.description !== undefined || dto.order !== undefined || dto.documentId !== undefined
  );
}

function assertAgendaEditable(status: string, touchesAgendaContent: boolean): void {
  const editableForContent = status === 'bozza' || status === 'convocata';
  // the discussion notes are written while the session is running
  const editableForDiscussion = editableForContent || status === 'in_corso';
  const allowed = touchesAgendaContent ? editableForContent : editableForDiscussion;
  if (!allowed) {
    throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
  }
}

function buildAgendaUpdateData(dto: UpdateAgendaItemDto): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (dto.title !== undefined) {
    data.title = dto.title;
  }
  if (dto.description !== undefined) {
    data.description = dto.description;
  }
  if (dto.discussion !== undefined) {
    data.discussion = dto.discussion;
  }
  if (dto.order !== undefined) {
    data.order = dto.order;
  }
  if (dto.documentId !== undefined) {
    data.documentId = dto.documentId;
  }
  return data;
}

const DEFAULT_ORDINARY_ITEMS: { title: string; description: string }[] = [
  { title: 'Nomina presidente e segretario', description: "Nomina del presidente e del segretario dell'assemblea" },
  { title: 'Approvazione bilancio consuntivo', description: 'Presentazione e approvazione del rendiconto annuale' },
  {
    title: 'Approvazione bilancio preventivo',
    description: "Presentazione e approvazione del preventivo per l'anno successivo",
  },
  { title: 'Comunicazioni amministratore', description: "Comunicazioni e aggiornamenti dall'amministratore" },
  { title: 'Varie ed eventuali', description: 'Punti non previsti in agenda' },
];

@Injectable()
export class AssembliesAgendaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async create(
    assemblyId: string,
    user: AuthenticatedUser,
    dto: CreateAgendaItemDto,
  ): Promise<AssemblyAgendaItemResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    const duringSession = assembly.status === 'in_corso';
    if (assembly.status !== 'bozza' && assembly.status !== 'convocata' && !duringSession) {
      throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
    }

    const created = await this.prisma.client.assemblyAgendaItem.create({
      data: {
        assemblyId,
        title: dto.title,
        description: dto.description ?? null,
        order: dto.order,
        documentId: dto.documentId ?? null,
        addedDuringSession: duringSession,
      },
    });
    await notifyAgendaChanged({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      assemblyId,
      changeKind: 'created',
      itemTitle: created.title,
    });
    return mapAgendaItem(created as unknown as AgendaItemRecord);
  }

  async update(
    assemblyId: string,
    itemId: string,
    user: AuthenticatedUser,
    dto: UpdateAgendaItemDto,
  ): Promise<AssemblyAgendaItemResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    const touchesAgendaContent = touchesContent(dto);
    assertAgendaEditable(assembly.status, touchesAgendaContent);

    const existing = await this.prisma.client.assemblyAgendaItem.findUnique({ where: { id: itemId } });
    if (!existing || existing.assemblyId !== assemblyId) {
      throw new NotFoundException('AGENDA_ITEM_NOT_FOUND');
    }

    const updated = await this.prisma.client.assemblyAgendaItem.update({
      where: { id: itemId },
      data: buildAgendaUpdateData(dto),
    });
    if (touchesAgendaContent) {
      await notifyAgendaChanged({
        prisma: this.prisma,
        transactionalEmail: this.transactionalEmail,
        assemblyId,
        changeKind: 'updated',
        itemTitle: updated.title,
      });
    }
    return mapAgendaItem(updated as unknown as AgendaItemRecord);
  }

  async remove(assemblyId: string, itemId: string, user: AuthenticatedUser): Promise<void> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    const existing = await this.prisma.client.assemblyAgendaItem.findUnique({ where: { id: itemId } });
    if (!existing || existing.assemblyId !== assemblyId) {
      throw new NotFoundException('AGENDA_ITEM_NOT_FOUND');
    }
    // during the live session only points raised in the session can be removed; convocation points stay
    const editable =
      assembly.status === 'bozza' ||
      assembly.status === 'convocata' ||
      (assembly.status === 'in_corso' && existing.addedDuringSession);
    if (!editable) {
      throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
    }

    await this.prisma.client.assemblyAgendaItem.delete({ where: { id: itemId } });
    // reindex remaining items so order stays contiguous and new items never reuse a freed number
    await this.prisma.client.assemblyAgendaItem.updateMany({
      where: { assemblyId, order: { gt: existing.order } },
      data: { order: { decrement: 1 } },
    });
    await notifyAgendaChanged({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      assemblyId,
      changeKind: 'removed',
      itemTitle: existing.title,
    });
  }

  suggest(assemblyType: string): SuggestedAgendaItemDto[] {
    if (assemblyType !== 'ordinaria') {
      return [];
    }
    return DEFAULT_ORDINARY_ITEMS.map((item, i) => {
      const dto = new SuggestedAgendaItemDto();
      dto.title = item.title;
      dto.description = item.description;
      dto.order = i + 1;
      return dto;
    });
  }
}
