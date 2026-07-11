import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import {
  CreateUnitDto,
  UpdateUnitDto,
  ListUnitsQueryDto,
  UnitResponseDto,
  AddUnitCondominoDto,
  UpdateUnitCondominoDto,
  CreateCondominoInlineDto,
  CreateUnitCondominoEntryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';
import { UnitWithTitolari, mapToResponse, buildUnitUpdateData } from './units.mappers';
import { recomputeRevisoreObbligatorio } from '../buildings/revisore.helpers';
import {
  resolveMainOnAttach,
  promoteSoleMember,
  applyAssignmentUpdate,
  ensureNoExistingProprietario,
} from './units-main.helpers';

const UNIT_INCLUDE = {
  unitCondomini: {
    include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
  },
} as const;

export interface UnitsListResponse extends PaginatedResponseDto<UnitResponseDto> {
  millesimalTotal: number;
  millesimalWarning: boolean;
}

@Injectable()
export class UnitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async list(studioId: string, query: ListUnitsQueryDto): Promise<UnitsListResponse> {
    await this.resolveBuilding(query.buildingId, studioId);
    const where = this.buildListWhere(query);
    const [items, total] = await Promise.all([
      this.prisma.client.unit.findMany({ where, include: UNIT_INCLUDE, ...paginateQuery(query) }),
      this.prisma.client.unit.count({ where }),
    ]);
    const millesimalTotal = await this.getMillesimalTotal(query.buildingId);
    const data = items.map((u) => mapToResponse(u as UnitWithTitolari));
    return {
      data,
      meta: buildPaginationMeta(total, query),
      millesimalTotal,
      millesimalWarning: millesimalTotal !== 1000,
    } as UnitsListResponse;
  }

  async get(id: string, studioId: string): Promise<UnitResponseDto> {
    const unit = await this.resolveUnit(id, studioId);
    return mapToResponse(unit);
  }

  async create(buildingId: string, studioId: string, dto: CreateUnitDto): Promise<UnitResponseDto> {
    await this.resolveBuilding(buildingId, studioId);
    await this.checkUniqueNumber(buildingId, dto.number);
    const unitsCount = await this.prisma.client.unit.count({
      where: { building: { studioId } },
    });
    await this.planFeatures.assertLimit(studioId, 'maxUnits', unitsCount);
    const unit = await this.prisma.client.unit.create({
      data: {
        buildingId,
        floor: dto.floor,
        number: dto.number,
        type: dto.type,
        sqm: dto.sqm,
        millesimi: dto.millesimi,
        foglio: dto.foglio,
        particella: dto.particella,
        subalterno: dto.subalterno,
        categoriaCatastale: dto.categoriaCatastale,
        renditaCatastale: dto.renditaCatastale,
        occupantsCount: dto.occupantsCount,
      },
    });
    if (dto.condomini && dto.condomini.length > 0) {
      for (const entry of dto.condomini) {
        await this.attachCondomino(unit.id, buildingId, studioId, entry);
      }
    }
    await recomputeRevisoreObbligatorio(this.prisma, buildingId);
    const created = await this.prisma.client.unit.findUnique({ where: { id: unit.id }, include: UNIT_INCLUDE });
    return mapToResponse(created as UnitWithTitolari);
  }

  async update(id: string, studioId: string, dto: UpdateUnitDto): Promise<UnitResponseDto> {
    const existing = await this.resolveUnit(id, studioId);
    if (dto.number !== undefined && dto.number !== existing.number) {
      await this.checkUniqueNumber(existing.buildingId, dto.number);
    }
    const updated = await this.prisma.client.unit.update({
      where: { id },
      data: buildUnitUpdateData(dto),
      include: UNIT_INCLUDE,
    });
    return mapToResponse(updated as UnitWithTitolari);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const unit = await this.resolveUnit(id, studioId);
    await this.prisma.client.unit.delete({ where: { id } });
    await recomputeRevisoreObbligatorio(this.prisma, unit.buildingId);
  }

  async addCondomino(unitId: string, studioId: string, dto: AddUnitCondominoDto): Promise<UnitResponseDto> {
    const unit = await this.resolveUnit(unitId, studioId);
    const entry: CreateUnitCondominoEntryDto = {
      condominoId: dto.condominoId,
      newCondomino: dto.newCondomino,
      titolo: dto.titolo,
      isMain: dto.isMain,
    };
    await this.attachCondomino(unitId, unit.buildingId, studioId, entry);
    const refreshed = await this.prisma.client.unit.findUnique({ where: { id: unitId }, include: UNIT_INCLUDE });
    return mapToResponse(refreshed as UnitWithTitolari);
  }

  async updateCondominoTitolo(
    unitId: string,
    condominoId: string,
    studioId: string,
    dto: UpdateUnitCondominoDto,
  ): Promise<UnitResponseDto> {
    await this.resolveUnit(unitId, studioId);
    const link = await this.prisma.client.unitCondomino.findUnique({
      where: { unitId_condominoId: { unitId, condominoId } },
    });
    if (!link) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (dto.isMain === false) {
      // il main si cambia promuovendo un altro membro, non si toglie e basta
      throw new BadRequestException('MAIN_UNSET_NOT_ALLOWED');
    }
    const newTitolo = dto.titolo ?? link.titolo;
    if (newTitolo === 'proprietario' && link.titolo !== 'proprietario') {
      await ensureNoExistingProprietario(this.prisma.client, unitId, condominoId);
    }
    await this.prisma.client.$transaction(async (tx) => {
      await applyAssignmentUpdate(tx, { unitId, condominoId, link, newTitolo, requestedMain: dto.isMain === true });
    });
    const refreshed = await this.prisma.client.unit.findUnique({ where: { id: unitId }, include: UNIT_INCLUDE });
    return mapToResponse(refreshed as UnitWithTitolari);
  }

  async removeCondomino(unitId: string, condominoId: string, studioId: string): Promise<UnitResponseDto> {
    await this.resolveUnit(unitId, studioId);
    const link = await this.prisma.client.unitCondomino.findUnique({
      where: { unitId_condominoId: { unitId, condominoId } },
    });
    if (!link) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    await this.prisma.client.$transaction(async (tx) => {
      await tx.unitCondomino.delete({ where: { unitId_condominoId: { unitId, condominoId } } });
      if (link.isMain) {
        await promoteSoleMember(tx, unitId, link.titolo);
      }
    });
    const refreshed = await this.prisma.client.unit.findUnique({ where: { id: unitId }, include: UNIT_INCLUDE });
    return mapToResponse(refreshed as UnitWithTitolari);
  }

  private async attachCondomino(
    unitId: string,
    buildingId: string,
    studioId: string,
    entry: CreateUnitCondominoEntryDto,
  ): Promise<void> {
    const condominoId = await this.resolveCondomino(entry, buildingId, studioId);
    const existing = await this.prisma.client.unitCondomino.findUnique({
      where: { unitId_condominoId: { unitId, condominoId } },
    });
    if (existing) {
      throw new ConflictException('UNIT_CONDOMINO_ALREADY_EXISTS');
    }
    if (entry.titolo === 'proprietario') {
      await ensureNoExistingProprietario(this.prisma.client, unitId);
    }
    await this.prisma.client.$transaction(async (tx) => {
      const isMain = await resolveMainOnAttach(tx, unitId, entry.titolo as Titolo, entry.isMain === true);
      await tx.unitCondomino.create({ data: { unitId, condominoId, titolo: entry.titolo as Titolo, isMain } });
    });
  }

  private async resolveCondomino(
    entry: CreateUnitCondominoEntryDto,
    buildingId: string,
    studioId: string,
  ): Promise<string> {
    if (entry.condominoId) {
      const condomino = await this.prisma.client.condomino.findUnique({ where: { id: entry.condominoId } });
      if (!condomino || condomino.buildingId !== buildingId) {
        throw new BadRequestException('CONDOMINO_NOT_IN_BUILDING');
      }
      return condomino.id;
    }
    if (!entry.newCondomino) {
      throw new BadRequestException('NEW_CONDOMINO_REQUIRED');
    }
    return this.createCondominoInline(entry.newCondomino, buildingId, studioId);
  }

  private async createCondominoInline(
    dto: CreateCondominoInlineDto,
    buildingId: string,
    studioId: string,
  ): Promise<string> {
    const existing = await this.prisma.client.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('EMAIL_ALREADY_TAKEN');
    }
    const activationToken = uuid();
    const tempPassword = await bcrypt.hash(uuid(), 12);
    const user = await this.prisma.client.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        passwordHash: tempPassword,
        role: 'condomino',
        studioId,
        isActive: false,
        activationToken,
      },
    });
    const condomino = await this.prisma.client.condomino.create({
      data: {
        userId: user.id,
        buildingId,
        phone: dto.phone,
        codiceFiscale: dto.codiceFiscale,
      },
    });
    return condomino.id;
  }

  private async resolveUnit(id: string, studioId: string): Promise<UnitWithTitolari> {
    const unit = await this.prisma.client.unit.findUnique({
      where: { id },
      include: { ...UNIT_INCLUDE, building: { select: { studioId: true, isActive: true } } },
    });
    if (!unit || unit.building.studioId !== studioId || !unit.building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return unit as UnitWithTitolari;
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async checkUniqueNumber(buildingId: string, number: string): Promise<void> {
    const existing = await this.prisma.client.unit.findUnique({
      where: { buildingId_number: { buildingId, number } },
    });
    if (existing) {
      throw new ConflictException('UNIT_NUMBER_ALREADY_EXISTS');
    }
  }

  private async getMillesimalTotal(buildingId: string): Promise<number> {
    const result = await this.prisma.client.unit.aggregate({
      where: { buildingId },
      _sum: { millesimi: true },
    });
    return Number(result._sum.millesimi ?? 0);
  }

  private buildListWhere(query: ListUnitsQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { buildingId: query.buildingId };
    if (query.search) {
      where.number = { contains: query.search, mode: 'insensitive' };
    }
    if (query.type) {
      where.type = query.type;
    }
    if (query.floor !== undefined) {
      where.floor = query.floor;
    }
    return where;
  }
}
