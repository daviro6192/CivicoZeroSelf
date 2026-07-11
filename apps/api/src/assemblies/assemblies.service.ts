import { Injectable, ConflictException, Logger } from '@nestjs/common';
import {
  AssemblyResponseDto,
  AssemblyConstraintsDto,
  CreateAssemblyDto,
  UpdateAssemblyDto,
  StartAssemblyDto,
  UpdatePresidencyDto,
  AttendanceReportDto,
  AttendanceEntryDto,
  ListAssembliesQueryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  CreateAssemblyFromDocumentDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  createAssemblyFromDocument,
  notifyAssemblyCancellation,
  buildAssemblyUpdateData,
} from './assemblies-from-document.helpers';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { AuthenticatedUser } from '../auth/types';
import { AssemblyRecord, ASSEMBLY_INCLUDE, ASSEMBLY_FULL_INCLUDE, mapToResponse, toNum } from './assemblies.mappers';
import { buildListWhere, requireStudio, resolveAssembly, verifyBuildingOwnership } from './assemblies.access';
import {
  MIN_NOTICE_DAYS,
  assertMinimumNotice,
  computeMinAssemblyDate,
  hasApprovedBudgetResolution,
  toVotingParticipants,
} from './assemblies.helpers';
import { checkQuorum, pickConvocation } from './assembly-voting';
import { AssembliesDocumentsService } from './assemblies.documents.service';
import { approveAnnualReportIfExists, lockBalanceSheetsForBuilding } from './assemblies.complete.helpers';
import { buildInitialParticipants } from './millesimi-attribution.helpers';

@Injectable()
export class AssembliesService {
  private readonly logger = new Logger(AssembliesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly planFeatures: PlanFeaturesService,
    private readonly documentsService: AssembliesDocumentsService,
    private readonly transactionalEmail: TransactionalEmailService,
  ) {}

  getConstraints(): AssemblyConstraintsDto {
    const now = new Date();
    const minDate = computeMinAssemblyDate(now);
    const year = String(minDate.getFullYear());
    const month = String(minDate.getMonth() + 1).padStart(2, '0');
    const day = String(minDate.getDate()).padStart(2, '0');
    const dto = new AssemblyConstraintsDto();
    dto.minNoticeDays = MIN_NOTICE_DAYS;
    dto.minDate = `${year}-${month}-${day}`;
    dto.now = now.toISOString();
    dto.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return dto;
  }

  async list(
    user: AuthenticatedUser,
    query: ListAssembliesQueryDto,
  ): Promise<PaginatedResponseDto<AssemblyResponseDto>> {
    const where = await buildListWhere(this.prisma, user, query);
    const [items, total] = await Promise.all([
      this.prisma.client.assembly.findMany({
        where,
        include: ASSEMBLY_INCLUDE,
        ...paginateQuery(query),
      }),
      this.prisma.client.assembly.count({ where }),
    ]);
    const data = (items as unknown as AssemblyRecord[]).map((a) => mapToResponse(a));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<AssemblyResponseDto>;
  }

  async get(id: string, user: AuthenticatedUser): Promise<AssemblyResponseDto> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    return mapToResponse(assembly);
  }

  async getAttendanceReport(id: string, user: AuthenticatedUser): Promise<AttendanceReportDto> {
    const assembly = await resolveAssembly(this.prisma, id, user);
    const entries: AttendanceEntryDto[] = (assembly.participants ?? []).map((p) => {
      const entry = new AttendanceEntryDto();
      entry.condominoId = p.condominoId;
      entry.condominoName = p.condomino?.user ? `${p.condomino.user.firstName} ${p.condomino.user.lastName}` : '';
      entry.rsvpStatus = p.rsvpStatus as AttendanceEntryDto['rsvpStatus'];
      entry.present = p.present;
      return entry;
    });

    const dto = new AttendanceReportDto();
    dto.totalConfirmed = entries.filter((e) => e.rsvpStatus === 'confirmed').length;
    dto.totalPresent = entries.filter((e) => e.present).length;
    dto.surprises = entries.filter((e) => e.present && e.rsvpStatus !== 'confirmed').length;
    dto.absentDespiteConfirm = entries.filter((e) => !e.present && e.rsvpStatus === 'confirmed').length;
    dto.entries = entries;
    return dto;
  }

  async create(user: AuthenticatedUser, dto: CreateAssemblyDto): Promise<AssemblyResponseDto> {
    const studioId = requireStudio(user);
    await verifyBuildingOwnership(this.prisma, dto.buildingId, studioId);

    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const yearAssemblies = await this.prisma.client.assembly.count({
      where: { building: { studioId }, createdAt: { gte: yearStart } },
    });
    await this.planFeatures.assertLimit(studioId, 'maxAssembliesPerYear', yearAssemblies);

    const { participants: participantsData, totalMillesimi } = await buildInitialParticipants(
      this.prisma,
      dto.buildingId,
    );

    const created = await this.prisma.client.assembly.create({
      data: {
        title: dto.title,
        type: dto.type,
        status: 'bozza',
        date: new Date(dto.date),
        time: dto.time,
        endTime: dto.endTime ?? null,
        location: dto.location,
        firstCall: dto.firstCall ? new Date(dto.firstCall) : null,
        secondCall: dto.secondCall ? new Date(dto.secondCall) : null,
        buildingId: dto.buildingId,
        annualReportId: dto.annualReportId ?? null,
        totalMillesimi,
        presentMillesimi: 0,
        quorumRequired: 0,
        quorumReached: false,
        participants: {
          create: participantsData,
        },
      },
      include: ASSEMBLY_FULL_INCLUDE,
    });
    return mapToResponse(created as unknown as AssemblyRecord);
  }

  async createFromDocument(user: AuthenticatedUser, dto: CreateAssemblyFromDocumentDto): Promise<AssemblyResponseDto> {
    return createAssemblyFromDocument(this.prisma, user, dto);
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateAssemblyDto): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'bozza') {
      throw new ConflictException('NOT_DRAFT');
    }
    const updated = await this.prisma.client.assembly.update({
      where: { id },
      data: buildAssemblyUpdateData(dto),
      include: ASSEMBLY_FULL_INCLUDE,
    });
    return mapToResponse(updated as unknown as AssemblyRecord);
  }

  async convoke(id: string, user: AuthenticatedUser): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'bozza') {
      throw new ConflictException('NOT_DRAFT');
    }
    assertMinimumNotice(existing.date);

    const updated = await this.prisma.client.assembly.update({
      where: { id },
      data: { status: 'convocata', convocationDate: new Date() },
      include: ASSEMBLY_FULL_INCLUDE,
    });

    try {
      await this.documentsService.sendConvocation(id, user, {});
    } catch (err) {
      this.logger.error(`Failed to enqueue convocation emails for assembly ${id}: ${(err as Error).message}`);
    }

    return mapToResponse(updated as unknown as AssemblyRecord);
  }

  async start(id: string, user: AuthenticatedUser, dto: StartAssemblyDto): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'convocata') {
      throw new ConflictException('NOT_CONVOKED');
    }

    await this.prisma.client.assemblyParticipant.updateMany({
      where: { assemblyId: id, rsvpStatus: 'confirmed', present: false },
      data: { present: true },
    });
    const refreshed = await resolveAssembly(this.prisma, id, user);

    const convocation = dto.convocation ?? pickConvocation(refreshed.firstCall, refreshed.secondCall);
    const participants = toVotingParticipants(refreshed);
    const totalMillesimi = toNum(refreshed.totalMillesimi);
    const quorum = checkQuorum(convocation, participants, totalMillesimi);
    // a missing quorum no longer blocks the start: the assembly always goes in_corso, but the real
    // outcome is recorded in quorumReached so the validity of the resolutions stays tracked
    const updated = await this.prisma.client.assembly.update({
      where: { id },
      data: {
        status: 'in_corso',
        convocation,
        presentMillesimi: quorum.intervenedMillesimi,
        quorumRequired: quorum.required,
        quorumReached: quorum.reached,
        heldDate: dto.heldDate ? new Date(dto.heldDate) : new Date(),
      },
      include: ASSEMBLY_FULL_INCLUDE,
    });
    return mapToResponse(updated as unknown as AssemblyRecord);
  }

  async cancel(id: string, user: AuthenticatedUser): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'bozza' && existing.status !== 'convocata') {
      throw new ConflictException('CANNOT_CANCEL');
    }
    const updated = await this.prisma.client.assembly.update({
      where: { id },
      data: { status: 'annullata' },
      include: ASSEMBLY_FULL_INCLUDE,
    });
    if (existing.status === 'convocata') {
      await notifyAssemblyCancellation({
        prisma: this.prisma,
        transactionalEmail: this.transactionalEmail,
        logger: this.logger,
        existing,
        assemblyId: id,
      });
    }
    return mapToResponse(updated as unknown as AssemblyRecord);
  }

  async complete(id: string, user: AuthenticatedUser): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status !== 'in_corso') {
      throw new ConflictException('NOT_IN_PROGRESS');
    }

    const updated = await this.prisma.client.assembly.update({
      where: { id },
      data: { status: 'conclusa' },
      include: ASSEMBLY_FULL_INCLUDE,
    });

    if (existing.annualReportId && hasApprovedBudgetResolution(existing)) {
      await approveAnnualReportIfExists(this.prisma, existing.annualReportId);
      await lockBalanceSheetsForBuilding(this.prisma, existing.buildingId, user.id);
    }

    return mapToResponse(updated as unknown as AssemblyRecord);
  }

  async setPresidency(id: string, user: AuthenticatedUser, dto: UpdatePresidencyDto): Promise<AssemblyResponseDto> {
    const existing = await resolveAssembly(this.prisma, id, user);
    if (existing.status === 'conclusa') {
      throw new ConflictException('ASSEMBLY_CONCLUDED');
    }
    const data: Record<string, unknown> = {};
    if (dto.presidentId !== undefined) {
      data.presidentId = dto.presidentId;
    }
    if (dto.secretaryId !== undefined) {
      data.secretaryId = dto.secretaryId;
    }
    if (Object.keys(data).length > 0) {
      await this.prisma.client.assembly.update({ where: { id }, data });
    }
    return this.get(id, user);
  }
}
