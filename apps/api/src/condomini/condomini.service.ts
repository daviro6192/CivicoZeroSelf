import { Injectable, NotFoundException, ForbiddenException, GoneException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { randomUUID as uuid } from 'crypto';
import { ConfigService } from '@nestjs/config';
import {
  CreateCondominoDto,
  UpdateCondominoDto,
  ListCondominiQueryDto,
  InviteCondominoDto,
  CondominoResponseDto,
  CondominoSummaryDto,
  ListRatesQueryDto,
  RateResponseDto,
  BulkCreateCondominoDto,
  BulkCreateCondominoResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { resolveEmailChange, sendEmailChangedNotifications } from './condomini-email-change.helpers';
import { createCondominoIbans, replaceCondominoIbans } from './condomini.iban.helpers';
import { buildUpdateFields, replaceUnitAssignments } from './condomini.update.helpers';
import { resolveMainOnAttach } from '../units/units-main.helpers';
import { AuthenticatedUser } from '../auth/types';
import { resolveOwnCondomino } from '../auth/own-condomino.helpers';
import { CondominoWithDelinquencies, CondominoWithRelations, mapToResponse, mapRate } from './condomini.mappers';
import { ExportBuilding, StaleCondomino } from './types';
import { validateBulkItems, prefetchBulkContext, prepareBulkItems, executeBulkCreate } from './condomini-bulk.helpers';
import { assertNoDuplicateCondomino, reuseExistingUser, createInactiveUser } from './condomini-create.helpers';
import { sendCondominoInviteEmail, sendBuildingLinkedEmail } from './condomini-notify.helpers';
import {
  CONDOMINO_INCLUDE,
  getDataForExport,
  findStaleCondomini,
  buildListWhere,
  buildRatesWhere,
  findWithRelations,
  getStudioBuildingNames,
  getUnpaidTotal,
  paginateCondomini,
  resolveBuildingName,
} from './condomini.queries';

@Injectable()
export class CondominiService {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly emailQueue: EmailQueueService,
    private readonly planFeatures: PlanFeaturesService,
  ) {
    this.appUrl = this.config.getOrThrow<string>('APP_URL');
  }

  async list(studioId: string, query: ListCondominiQueryDto): Promise<PaginatedResponseDto<CondominoSummaryDto>> {
    const where = await buildListWhere(this.prisma, studioId, query);
    const all = await this.prisma.client.condomino.findMany({
      where,
      include: { ...CONDOMINO_INCLUDE, _count: { select: { delinquencies: true } } },
    });
    const names = await getStudioBuildingNames(this.prisma, studioId);
    const { data, total } = paginateCondomini(all as unknown as CondominoWithDelinquencies[], query, names);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<CondominoSummaryDto>;
  }

  async create(studioId: string, dto: CreateCondominoDto): Promise<CondominoResponseDto> {
    const building = await this.verifyBuildingOwnership(dto.buildingId, studioId);
    if (dto.unitId) {
      await this.verifyUnitInBuilding(dto.unitId, dto.buildingId);
    }
    const existing = await this.prisma.client.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      await assertNoDuplicateCondomino(this.prisma, existing.id, dto.buildingId);
    }
    await this.assertCondominoLimit(studioId);
    const resolved = existing
      ? await reuseExistingUser(this.prisma, existing)
      : await createInactiveUser(this.prisma, studioId, dto);
    const condomino = await this.prisma.client.condomino.create({
      data: {
        userId: resolved.userId,
        buildingId: dto.buildingId,
        phone: dto.phone,
        codiceFiscale: dto.codiceFiscale,
        dateOfBirth: dto.dateOfBirth,
        placeOfBirth: dto.placeOfBirth,
        residenza: dto.residenza,
        sharingMethod: dto.sharingMethod ?? 'email',
      },
    });
    await this.attachUnit(condomino.id, dto);
    await createCondominoIbans(this.prisma, condomino.id, dto.ibans);
    if (dto.sendInvite) {
      if (resolved.isActive) {
        await sendBuildingLinkedEmail(this.emailQueue, this.appUrl, dto.email, building.name);
      } else {
        const invite = { email: dto.email, token: resolved.activationToken ?? '', buildingName: building.name };
        await sendCondominoInviteEmail(this.emailQueue, this.appUrl, invite);
      }
    }
    const created = await findWithRelations(this.prisma, condomino.id);
    return mapToResponse(created, 0, building.name);
  }

  private async assertCondominoLimit(studioId: string): Promise<void> {
    const condominiCount = await this.prisma.client.condomino.count({ where: { user: { studioId } } });
    await this.planFeatures.assertLimit(studioId, 'maxCondomini', condominiCount);
  }

  private async attachUnit(condominoId: string, dto: CreateCondominoDto): Promise<void> {
    if (!dto.unitId) {
      return;
    }
    const unitId = dto.unitId;
    const titolo = (dto.titolo ?? 'proprietario') as Titolo;
    await this.prisma.client.$transaction(async (tx) => {
      const isMain = await resolveMainOnAttach(tx, unitId, titolo, dto.isMain === true);
      await tx.unitCondomino.create({ data: { unitId, condominoId, titolo, isMain } });
    });
  }

  async get(id: string, user: AuthenticatedUser): Promise<CondominoResponseDto> {
    await this.assertOwnAccess(id, user);
    const { condomino, buildingName } = await this.resolveCondomino(id, user.studioId);
    const totalUnpaid = await getUnpaidTotal(this.prisma, id);
    return mapToResponse(condomino, totalUnpaid, buildingName);
  }

  async update(id: string, studioId: string, dto: UpdateCondominoDto): Promise<CondominoResponseDto> {
    const { condomino, buildingName } = await this.resolveCondomino(id, studioId);
    const { userFields, condFields } = buildUpdateFields(dto);
    const emailChange = await resolveEmailChange(this.prisma, dto.email, condomino.user.email, condomino.userId);
    if (emailChange) {
      userFields.email = emailChange.newEmail;
    }
    await this.prisma.client.$transaction(async (tx) => {
      if (Object.keys(userFields).length > 0) {
        await tx.user.update({ where: { id: condomino.userId }, data: userFields });
      }
      if (Object.keys(condFields).length > 0) {
        await tx.condomino.update({ where: { id }, data: condFields });
      }
      if (dto.unitAssignments !== undefined) {
        await replaceUnitAssignments(tx, id, dto.unitAssignments);
      }
      if (dto.ibans !== undefined) {
        await replaceCondominoIbans(tx, id, dto.ibans);
      }
    });
    if (emailChange) {
      await sendEmailChangedNotifications(this.prisma, this.emailQueue, emailChange);
    }
    const [updated, totalUnpaid] = await Promise.all([
      findWithRelations(this.prisma, id),
      getUnpaidTotal(this.prisma, id),
    ]);
    const resolvedName = await resolveBuildingName(this.prisma, dto.buildingId, condomino.buildingId, buildingName);
    return mapToResponse(updated, totalUnpaid, resolvedName);
  }

  async getOwnIbans(user: AuthenticatedUser): Promise<{ id: string; iban: string; label?: string }[]> {
    const condomino = await resolveOwnCondomino(this.prisma, user);
    if (!condomino) {
      return [];
    }
    const ibans = await this.prisma.client.condominoIban.findMany({
      where: { condominoId: condomino.id },
      orderBy: { createdAt: 'asc' },
    });
    return ibans.map((row) => ({
      id: row.id,
      iban: row.iban,
      label: row.label ?? undefined,
    }));
  }

  async delete(id: string, studioId: string): Promise<void> {
    const { condomino } = await this.resolveCondomino(id, studioId);
    if (!condomino.isActive) {
      throw new GoneException('CONDOMINO_ALREADY_DEACTIVATED');
    }
    await this.prisma.client.$transaction(async (tx) => {
      await tx.unitCondomino.deleteMany({ where: { condominoId: id } });
      await tx.condomino.update({ where: { id }, data: { isActive: false } });
      await tx.user.update({ where: { id: condomino.userId }, data: { isActive: false } });
    });
  }

  async createBulk(studioId: string, dto: BulkCreateCondominoDto): Promise<BulkCreateCondominoResponseDto> {
    const building = await this.verifyBuildingOwnership(dto.buildingId, studioId);
    const context = await prefetchBulkContext(this.prisma, dto.buildingId, dto.items);
    const errors = validateBulkItems(dto.items, context);

    if (errors.length > 0) {
      return { totalProcessed: dto.items.length, totalCreated: 0, errors };
    }

    const prepared = await prepareBulkItems(dto.items, context);
    await executeBulkCreate(this.prisma, studioId, dto.buildingId, prepared);

    if (dto.sendInvite) {
      for (const p of prepared) {
        if (p.existingUser?.isActive) {
          await sendBuildingLinkedEmail(this.emailQueue, this.appUrl, p.item.email, building.name);
        } else {
          const invite = { email: p.item.email, token: p.activationToken, buildingName: building.name };
          await sendCondominoInviteEmail(this.emailQueue, this.appUrl, invite);
        }
      }
    }

    return { totalProcessed: dto.items.length, totalCreated: prepared.length, errors: [] };
  }

  async invite(id: string, studioId: string, dto: InviteCondominoDto): Promise<{ message: string; qrCode?: string }> {
    const { condomino, buildingName } = await this.resolveCondomino(id, studioId);
    const activationToken = uuid();
    await this.prisma.client.user.update({ where: { id: condomino.userId }, data: { activationToken } });
    const url = `${this.appUrl}/activate?token=${activationToken}`;
    let qrCode: string | undefined;
    if (dto.generateQr) {
      qrCode = await QRCode.toDataURL(url);
    }
    if (dto.sendEmail) {
      const invite = { email: condomino.user.email, token: activationToken, buildingName, qrCode };
      await sendCondominoInviteEmail(this.emailQueue, this.appUrl, invite);
    }
    return { message: 'Invite sent', qrCode };
  }

  async getRates(
    id: string,
    user: AuthenticatedUser,
    query: ListRatesQueryDto,
  ): Promise<PaginatedResponseDto<RateResponseDto>> {
    await this.assertOwnAccess(id, user);
    const { condomino } = await this.resolveCondomino(id, user.studioId);
    const where = buildRatesWhere(id, query);
    const [items, total] = await Promise.all([
      this.prisma.client.rate.findMany({
        where,
        include: { unit: true },
        ...paginateQuery(query),
      }),
      this.prisma.client.rate.count({ where }),
    ]);
    const titolariNames = `${condomino.user.firstName} ${condomino.user.lastName}`.trim();
    const data = items.map((r) => mapRate(r, r.unit.number, Number(r.unit.millesimi), titolariNames));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<RateResponseDto>;
  }

  async getDataForExport(
    buildingId: string,
    studioId: string,
  ): Promise<{ building: ExportBuilding; condomini: CondominoWithRelations[] }> {
    return getDataForExport(this.prisma, buildingId, studioId);
  }

  async findStale(thresholdDays: number): Promise<StaleCondomino[]> {
    return findStaleCondomini(this.prisma, thresholdDays);
  }

  private async resolveCondomino(
    id: string,
    studioId: string | null,
  ): Promise<{ condomino: CondominoWithRelations; buildingName: string }> {
    const condomino = await findWithRelations(this.prisma, id);
    const building = await this.prisma.client.building.findUnique({
      where: { id: condomino.buildingId },
    });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return { condomino, buildingName: building.name };
  }

  private async assertOwnAccess(condominoId: string, user: AuthenticatedUser): Promise<void> {
    if (user.role !== 'condomino') {
      return;
    }
    const own = await this.prisma.client.condomino.findFirst({ where: { id: condominoId, userId: user.id } });
    if (!own) {
      throw new ForbiddenException('FORBIDDEN');
    }
  }

  private async verifyBuildingOwnership(
    buildingId: string,
    studioId: string,
  ): Promise<{ id: string; name: string; studioId: string }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  private async verifyUnitInBuilding(unitId: string, buildingId: string): Promise<void> {
    const unit = await this.prisma.client.unit.findUnique({ where: { id: unitId } });
    if (!unit || unit.buildingId !== buildingId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }
}
