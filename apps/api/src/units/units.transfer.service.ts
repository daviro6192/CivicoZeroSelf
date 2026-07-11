import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import { Titolo } from '@prisma/client';
import {
  TransferUnitDto,
  UnitOwnershipHistoryItemDto,
  CreateCondominoInlineDto,
  UnitResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { UnitWithTitolari, mapToResponse } from './units.mappers';

const UNIT_INCLUDE = {
  unitCondomini: {
    include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
  },
} as const;

interface UnitForTransfer {
  id: string;
  buildingId: string;
  unitCondomini: { condominoId: string; titolo: Titolo }[];
}

@Injectable()
export class UnitsTransferService {
  constructor(private readonly prisma: PrismaService) {}

  async transfer(
    unitId: string,
    studioId: string,
    performedBy: string,
    dto: TransferUnitDto,
  ): Promise<UnitResponseDto> {
    const unit = await this.resolveUnit(unitId, studioId);
    const transferDate = this.parseDate(dto.transferDate);
    const newCondominoId = await this.resolveTargetCondomino(dto, unit.buildingId, studioId);
    const oldProprietario = unit.unitCondomini.find((uc) => uc.titolo === 'proprietario');
    if (oldProprietario && oldProprietario.condominoId === newCondominoId) {
      throw new ConflictException('TRANSFER_SAME_CONDOMINO');
    }

    await this.prisma.client.$transaction(async (tx) => {
      await tx.unitCondomino.deleteMany({ where: { unitId } });
      await tx.unitCondomino.create({
        data: { unitId, condominoId: newCondominoId, titolo: 'proprietario' as Titolo, isMain: true },
      });
      await tx.unitOwnershipHistory.create({
        data: {
          unitId,
          oldCondominoId: oldProprietario?.condominoId ?? null,
          newCondominoId,
          transferDate,
          performedBy,
        },
      });
    });

    const refreshed = await this.prisma.client.unit.findUnique({ where: { id: unitId }, include: UNIT_INCLUDE });
    return mapToResponse(refreshed as UnitWithTitolari);
  }

  async getOwnershipHistory(unitId: string, studioId: string): Promise<UnitOwnershipHistoryItemDto[]> {
    await this.resolveUnit(unitId, studioId);
    const rows = await this.prisma.client.unitOwnershipHistory.findMany({
      where: { unitId },
      orderBy: { transferDate: 'desc' },
    });
    const condominoIds = new Set<string>();
    for (const r of rows) {
      if (r.oldCondominoId) {
        condominoIds.add(r.oldCondominoId);
      }
      condominoIds.add(r.newCondominoId);
    }
    const condomini = await this.prisma.client.condomino.findMany({
      where: { id: { in: [...condominoIds] } },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
    const nameById = new Map<string, string>();
    for (const c of condomini) {
      nameById.set(c.id, `${c.user.firstName} ${c.user.lastName}`);
    }
    return rows.map((r) => ({
      id: r.id,
      oldCondominoId: r.oldCondominoId ?? null,
      oldCondominoName: r.oldCondominoId ? (nameById.get(r.oldCondominoId) ?? null) : null,
      newCondominoId: r.newCondominoId,
      newCondominoName: nameById.get(r.newCondominoId) ?? '',
      transferDate: r.transferDate.toISOString().slice(0, 10),
      performedBy: r.performedBy,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  private parseDate(input: string): Date {
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('INVALID_TRANSFER_DATE');
    }
    return date;
  }

  private async resolveTargetCondomino(dto: TransferUnitDto, buildingId: string, studioId: string): Promise<string> {
    if (dto.newCondominoId) {
      const condomino = await this.prisma.client.condomino.findUnique({ where: { id: dto.newCondominoId } });
      if (!condomino || condomino.buildingId !== buildingId) {
        throw new BadRequestException('CONDOMINO_NOT_IN_BUILDING');
      }
      return condomino.id;
    }
    if (!dto.newCondomino) {
      throw new BadRequestException('NEW_CONDOMINO_REQUIRED');
    }
    return this.createCondominoInline(dto.newCondomino, buildingId, studioId);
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

  private async resolveUnit(id: string, studioId: string): Promise<UnitForTransfer> {
    const unit = await this.prisma.client.unit.findUnique({
      where: { id },
      include: {
        unitCondomini: { select: { condominoId: true, titolo: true } },
        building: { select: { studioId: true, isActive: true } },
      },
    });
    if (!unit || unit.building.studioId !== studioId || !unit.building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return { id: unit.id, buildingId: unit.buildingId, unitCondomini: unit.unitCondomini };
  }
}
