import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  AssemblyResponseDto,
  BulkPresenceUpdateDto,
  CreateResolutionDto,
  ResolutionResponseDto,
  RsvpDto,
  UpdateParticipantDto,
  UpdateResolutionDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { AuthenticatedUser } from '../auth/types';
import { mapToResponse, toNum, AssemblyRecord } from './assemblies.mappers';
import { resolveAssembly } from './assemblies.access';
import { recalcPresentMillesimi } from './assemblies.helpers';
import { isResolutionApproved } from './assembly-voting';
import { notifyAssemblyCondomino } from './assemblies.notifications';
import {
  assertEditableForParticipantChange,
  assertNotAlreadyParticipant,
  fetchCondominoWithUnits,
  recalcTotalMillesimi,
  sumMillesimi,
} from './assemblies.participants-editor.helpers';
import { assertValidDelegate, toResolutionDto } from './assemblies.resolutions.helpers';

@Injectable()
export class AssembliesParticipantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  async updateParticipant(
    assemblyId: string,
    participantId: string,
    user: AuthenticatedUser,
    dto: UpdateParticipantDto,
  ): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, assemblyId, user);
    if (existing.status !== 'in_corso' && existing.status !== 'convocata') {
      throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
    }

    const participant = existing.participants?.find((p) => p.id === participantId);
    if (!participant) {
      throw new NotFoundException('PARTICIPANT_NOT_FOUND');
    }

    if (dto.delegateTo) {
      assertValidDelegate(existing, participant.condominoId, dto.delegateTo);
    }

    await this.prisma.client.assemblyParticipant.update({
      where: { id: participantId },
      data: {
        present: dto.present ?? participant.present,
        delegateToId: dto.delegateTo === undefined ? participant.delegateToId : dto.delegateTo,
      },
    });

    if (existing.status === 'in_corso') {
      await recalcPresentMillesimi(this.prisma, assemblyId);
    }

    await this.maybeNotifyDelegation(existing, dto.delegateTo ?? null, participant.delegateToId);

    return this.loadResponse(assemblyId, user);
  }

  async bulkUpdatePresence(
    assemblyId: string,
    user: AuthenticatedUser,
    dto: BulkPresenceUpdateDto,
  ): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, assemblyId, user);
    if (existing.status !== 'in_corso' && existing.status !== 'convocata') {
      throw new ConflictException('ASSEMBLY_NOT_EDITABLE');
    }
    if (dto.updates.length === 0) {
      return this.loadResponse(assemblyId, user);
    }
    this.assertParticipantsBelong(existing, dto.updates);

    await this.prisma.client.$transaction(
      dto.updates.map((u) =>
        this.prisma.client.assemblyParticipant.update({
          where: { id: u.participantId },
          data: { present: u.present },
        }),
      ),
    );

    if (existing.status === 'in_corso') {
      await recalcPresentMillesimi(this.prisma, assemblyId);
    }

    return this.loadResponse(assemblyId, user);
  }

  private assertParticipantsBelong(assembly: AssemblyRecord, updates: BulkPresenceUpdateDto['updates']): void {
    const owned = new Set((assembly.participants ?? []).map((p) => p.id));
    const seen = new Set<string>();
    for (const u of updates) {
      if (!owned.has(u.participantId)) {
        throw new BadRequestException('PARTICIPANT_NOT_IN_ASSEMBLY');
      }
      if (seen.has(u.participantId)) {
        throw new BadRequestException('DUPLICATE_PARTICIPANT_ID');
      }
      seen.add(u.participantId);
    }
  }

  private async maybeNotifyDelegation(
    assembly: AssemblyRecord,
    newDelegateTo: string | null,
    oldDelegateTo: string | null,
  ): Promise<void> {
    if (!newDelegateTo || newDelegateTo === oldDelegateTo) {
      return;
    }
    await notifyAssemblyCondomino({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      assemblyId: assembly.id,
      targetCondominoId: newDelegateTo,
      studioId: assembly.building?.studioId,
      title: `Hai ricevuto una delega per l'assemblea "${assembly.title}"`,
      body: `Un altro condomino ti ha delegato a rappresentarlo all'assemblea "${assembly.title}". Puoi visualizzare i dettagli dal portale condomino.`,
    });
  }

  async createResolution(
    id: string,
    user: AuthenticatedUser,
    dto: CreateResolutionDto,
  ): Promise<ResolutionResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'in_corso') {
      throw new ConflictException('NOT_IN_PROGRESS');
    }
    const totalMillesimi = toNum(existing.totalMillesimi);
    const approved = isResolutionApproved(dto.majorityType, dto.votesFor, dto.votesAgainst, totalMillesimi);

    const created = await this.prisma.client.assemblyResolution.create({
      data: {
        assemblyId: id,
        title: dto.title,
        description: dto.description ?? null,
        majorityType: dto.majorityType,
        votesFor: dto.votesFor,
        votesAgainst: dto.votesAgainst,
        approved,
      },
    });

    return toResolutionDto(created);
  }

  async updateResolution(
    assemblyId: string,
    resolutionId: string,
    user: AuthenticatedUser,
    dto: UpdateResolutionDto,
  ): Promise<ResolutionResponseDto> {
    const existing = await resolveAssembly(this.prisma, assemblyId, user);
    if (existing.status !== 'in_corso') {
      throw new ConflictException('NOT_IN_PROGRESS');
    }
    const resolution = await this.prisma.client.assemblyResolution.findUnique({ where: { id: resolutionId } });
    if (!resolution || resolution.assemblyId !== assemblyId) {
      throw new NotFoundException('RESOLUTION_NOT_FOUND');
    }

    const majorityType = dto.majorityType ?? (resolution.majorityType as CreateResolutionDto['majorityType']);
    const votesFor = dto.votesFor ?? toNum(resolution.votesFor);
    const votesAgainst = dto.votesAgainst ?? toNum(resolution.votesAgainst);
    const approved = isResolutionApproved(majorityType, votesFor, votesAgainst, toNum(existing.totalMillesimi));

    const updated = await this.prisma.client.assemblyResolution.update({
      where: { id: resolutionId },
      data: {
        title: dto.title ?? resolution.title,
        description: dto.description === undefined ? resolution.description : dto.description,
        majorityType,
        votesFor,
        votesAgainst,
        approved,
      },
    });
    return toResolutionDto(updated);
  }

  async deleteResolution(assemblyId: string, resolutionId: string, user: AuthenticatedUser): Promise<void> {
    const existing = await resolveAssembly(this.prisma, assemblyId, user);
    if (existing.status !== 'in_corso') {
      throw new ConflictException('NOT_IN_PROGRESS');
    }
    const resolution = await this.prisma.client.assemblyResolution.findUnique({ where: { id: resolutionId } });
    if (!resolution || resolution.assemblyId !== assemblyId) {
      throw new NotFoundException('RESOLUTION_NOT_FOUND');
    }
    await this.prisma.client.assemblyResolution.delete({ where: { id: resolutionId } });
  }

  async rsvp(id: string, user: AuthenticatedUser, dto: RsvpDto): Promise<AssemblyResponseDto> {
    if (user.role !== 'condomino') {
      throw new ForbiddenException('ONLY_CONDOMINO');
    }
    const assembly = await this.prisma.client.assembly.findUnique({ where: { id } });
    if (!assembly) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const condomino = await this.prisma.client.condomino.findFirst({
      where: { userId: user.id, buildingId: assembly.buildingId },
      select: { id: true, isActive: true },
    });
    if (!condomino || !condomino.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (assembly.status !== 'convocata') {
      throw new ConflictException('RSVP_NOT_ALLOWED');
    }

    if (dto.delegateTo) {
      const delegate = await this.prisma.client.assemblyParticipant.findFirst({
        where: { assemblyId: id, condominoId: dto.delegateTo },
      });
      if (!delegate) {
        throw new BadRequestException('INVALID_DELEGATE');
      }
    }

    await this.prisma.client.assemblyParticipant.update({
      where: { assemblyId_condominoId: { assemblyId: id, condominoId: condomino.id } },
      data: {
        rsvpStatus: dto.status,
        delegateToId: dto.delegateTo ?? null,
      },
    });

    await this.notifyRsvpConfirmation(id, assembly.buildingId, condomino.id, dto.status);

    return this.loadResponse(id, user);
  }

  private async notifyRsvpConfirmation(
    assemblyId: string,
    buildingId: string,
    condominoId: string,
    status: string,
  ): Promise<void> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { studioId: true },
    });
    await notifyAssemblyCondomino({
      prisma: this.prisma,
      transactionalEmail: this.transactionalEmail,
      assemblyId,
      targetCondominoId: condominoId,
      studioId: building?.studioId,
      title: `Conferma RSVP per l'assemblea`,
      body: `La tua risposta "${status}" per l'assemblea e stata registrata correttamente.`,
    });
  }

  async addParticipant(assemblyId: string, user: AuthenticatedUser, condominoId: string): Promise<AssemblyResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    assertEditableForParticipantChange(assembly);
    assertNotAlreadyParticipant(assembly, condominoId);
    const condomino = await fetchCondominoWithUnits(this.prisma, condominoId, assembly.buildingId);
    if (!condomino) {
      throw new NotFoundException('CONDOMINO_NOT_FOUND');
    }
    const millesimi = sumMillesimi(condomino);
    await this.prisma.client.assemblyParticipant.create({
      data: { assemblyId, condominoId, millesimi },
    });
    await recalcTotalMillesimi(this.prisma, assemblyId);
    return this.loadResponse(assemblyId, user);
  }

  async removeParticipant(
    assemblyId: string,
    user: AuthenticatedUser,
    condominoId: string,
  ): Promise<AssemblyResponseDto> {
    const assembly = await resolveAssembly(this.prisma, assemblyId, user);
    assertEditableForParticipantChange(assembly);
    const participant = (assembly.participants ?? []).find((p) => p.condominoId === condominoId);
    if (!participant) {
      throw new NotFoundException('PARTICIPANT_NOT_FOUND');
    }
    await this.prisma.client.assemblyParticipant.delete({
      where: { id: participant.id },
    });
    await recalcTotalMillesimi(this.prisma, assemblyId);
    return this.loadResponse(assemblyId, user);
  }

  private async loadResponse(id: string, user: AuthenticatedUser): Promise<AssemblyResponseDto> {
    const assembly: AssemblyRecord = await resolveAssembly(this.prisma, id, user);
    return mapToResponse(assembly);
  }
}
