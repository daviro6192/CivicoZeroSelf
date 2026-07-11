import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import {
  CreateCommonPropertyDto,
  UpdateCommonPropertyDto,
  ListCommonPropertiesQueryDto,
  CommonPropertyResponseDto,
  ImuSummaryQueryDto,
  ImuSummaryResponseDto,
  ImuUnitShareDto,
  GenerateImuF24Dto,
  F24ResponseDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { STORAGE_SERVICE, StorageService } from '../documents/storage/storage.service';
import { F24PdfService } from '../f24/f24.pdf.service';
import { finalizeF24, F24BuildingContext } from '../f24/f24.archive';
import { mapF24ToResponse } from '../f24/f24.mappers';
import { day16 } from '../f24/f24.helpers';
import { computeImu, round2, IMU_CODICE_TRIBUTO } from './imu.helpers';

const CENT = 0.005;

interface CommonPropertyRow {
  id: string;
  buildingId: string;
  description: string;
  categoria: string;
  rendita: unknown;
  possessoPct: unknown;
  aliquota: unknown;
  createdAt: Date;
}

function mapProperty(row: CommonPropertyRow): CommonPropertyResponseDto {
  const amounts = computeImu({
    categoria: row.categoria,
    rendita: Number(row.rendita),
    possessoPct: Number(row.possessoPct),
    aliquota: Number(row.aliquota),
  });
  return {
    id: row.id,
    buildingId: row.buildingId,
    description: row.description,
    categoria: row.categoria,
    rendita: Number(row.rendita),
    possessoPct: Number(row.possessoPct),
    aliquota: Number(row.aliquota),
    ...amounts,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class ImuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: F24PdfService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async list(studioId: string, query: ListCommonPropertiesQueryDto): Promise<CommonPropertyResponseDto[]> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const rows = await this.prisma.client.commonProperty.findMany({
      where: { buildingId: query.buildingId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(mapProperty);
  }

  async create(studioId: string, dto: CreateCommonPropertyDto): Promise<CommonPropertyResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    const created = await this.prisma.client.commonProperty.create({
      data: {
        buildingId: dto.buildingId,
        description: dto.description.trim(),
        categoria: dto.categoria.trim().toUpperCase(),
        rendita: dto.rendita,
        possessoPct: dto.possessoPct,
        aliquota: dto.aliquota,
      },
    });
    return mapProperty(created);
  }

  async update(id: string, studioId: string, dto: UpdateCommonPropertyDto): Promise<CommonPropertyResponseDto> {
    await this.resolve(id, studioId);
    const updated = await this.prisma.client.commonProperty.update({
      where: { id },
      data: {
        ...(dto.description !== undefined && { description: dto.description.trim() }),
        ...(dto.categoria !== undefined && { categoria: dto.categoria.trim().toUpperCase() }),
        ...(dto.rendita !== undefined && { rendita: dto.rendita }),
        ...(dto.possessoPct !== undefined && { possessoPct: dto.possessoPct }),
        ...(dto.aliquota !== undefined && { aliquota: dto.aliquota }),
      },
    });
    return mapProperty(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    await this.resolve(id, studioId);
    await this.prisma.client.commonProperty.delete({ where: { id } });
  }

  async getSummary(studioId: string, query: ImuSummaryQueryDto): Promise<ImuSummaryResponseDto> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const properties = await this.list(studioId, { buildingId: query.buildingId });
    const totalAnnua = round2(properties.reduce((sum, property) => sum + property.annua, 0));
    const totalAcconto = round2(properties.reduce((sum, property) => sum + property.acconto, 0));
    return {
      buildingId: query.buildingId,
      year: query.year,
      totalBase: round2(properties.reduce((sum, property) => sum + property.base, 0)),
      totalAnnua,
      totalAcconto,
      totalSaldo: round2(totalAnnua - totalAcconto),
      accontoDueDate: day16(query.year, 6).toISOString().slice(0, 10),
      saldoDueDate: day16(query.year, 12).toISOString().slice(0, 10),
      properties,
      unitShares: await this.loadUnitShares(query.buildingId, totalAnnua),
    };
  }

  // Creates the debit F24 for the requested installment (tributo 3918, due on
  // June/December 16) and archives its pdf and tracciato like the
  // withholding F24s.
  async generateF24(studioId: string, userId: string, dto: GenerateImuF24Dto): Promise<F24ResponseDto> {
    const building = await this.resolveBuilding(dto.buildingId, studioId);
    const summary = await this.getSummary(studioId, { buildingId: dto.buildingId, year: dto.year });
    const amount = dto.rata === 'acconto' ? summary.totalAcconto : summary.totalSaldo;
    if (amount < CENT) {
      throw new BadRequestException('NO_IMU_DUE');
    }
    const month = dto.rata === 'acconto' ? 6 : 12;
    const created = await this.prisma.client.f24Model.create({
      data: {
        buildingId: dto.buildingId,
        dueDate: day16(dto.year, month),
        totalAmount: amount,
        lines: {
          create: [{ codiceTributo: IMU_CODICE_TRIBUTO, referenceMonth: month, referenceYear: dto.year, amount }],
        },
      },
    });
    const finalized = await finalizeF24(
      { prisma: this.prisma, storage: this.storage, pdf: this.pdf },
      created.id,
      building,
      userId,
    );
    return mapF24ToResponse(finalized);
  }

  // Millesimal split of the yearly imu over the units with their main
  // condomino, normalized on the real millesimi total of the building.
  private async loadUnitShares(buildingId: string, totalAnnua: number): Promise<ImuUnitShareDto[]> {
    const units = await this.prisma.client.unit.findMany({
      where: { buildingId },
      include: {
        unitCondomini: {
          where: { isMain: true },
          include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
        },
      },
      orderBy: { number: 'asc' },
    });
    const totalMillesimi = units.reduce((sum, unit) => sum + Number(unit.millesimi), 0);
    return units.map((unit) => {
      const user = unit.unitCondomini[0]?.condomino.user;
      const quotaAnnua = totalMillesimi > 0 ? round2((totalAnnua * Number(unit.millesimi)) / totalMillesimi) : 0;
      const quotaAcconto = round2(quotaAnnua / 2);
      return {
        unitId: unit.id,
        unitNumber: unit.number,
        condominoName: user ? `${user.firstName} ${user.lastName}`.trim() : '',
        millesimi: Number(unit.millesimi),
        quotaAnnua,
        quotaAcconto,
        quotaSaldo: round2(quotaAnnua - quotaAcconto),
      };
    });
  }

  private async resolve(id: string, studioId: string): Promise<void> {
    const property = await this.prisma.client.commonProperty.findUnique({
      where: { id },
      include: { building: { select: { studioId: true } } },
    });
    if (!property || property.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    await this.resolveBuilding(buildingId, studioId);
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<F24BuildingContext> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      include: { studio: { select: { name: true } } },
    });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    return building;
  }
}
