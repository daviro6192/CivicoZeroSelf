import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  AccountResponseDto,
  CreateAccountDto,
  UpdateAccountDto,
  ListAccountsQueryDto,
  UpdateNotaIntegrativaDto,
} from '@civicozero/shared';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ACCOUNT_INCLUDE, AccountWithCounts, mapAccountToResponse } from './accounting.mappers';
import { seedDefaultChart, syncDefaultChart } from './posting.helpers';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(studioId: string, query: ListAccountsQueryDto): Promise<AccountResponseDto[]> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const accounts = await this.prisma.client.account.findMany({
      where: {
        buildingId: query.buildingId,
        ...(query.includeInactive ? {} : { isActive: true }),
      },
      include: ACCOUNT_INCLUDE,
      orderBy: { code: 'asc' },
    });
    return accounts.map(mapAccountToResponse);
  }

  async create(studioId: string, dto: CreateAccountDto): Promise<AccountResponseDto> {
    await this.assertBuildingInStudio(dto.buildingId, studioId);
    await this.assertCodeAvailable(dto.buildingId, dto.code);
    if (dto.parentId) {
      const parent = await this.prisma.client.account.findUnique({ where: { id: dto.parentId } });
      if (!parent || parent.buildingId !== dto.buildingId || !parent.isActive) {
        throw new NotFoundException('PARENT_ACCOUNT_NOT_FOUND');
      }
      if (parent.type !== dto.type) {
        throw new BadRequestException('PARENT_TYPE_MISMATCH');
      }
    }
    const created = await this.prisma.client.account.create({
      data: {
        buildingId: dto.buildingId,
        code: dto.code,
        name: dto.name,
        type: dto.type,
        parentId: dto.parentId ?? null,
      },
      include: ACCOUNT_INCLUDE,
    });
    return mapAccountToResponse(created);
  }

  async update(id: string, studioId: string, dto: UpdateAccountDto): Promise<AccountResponseDto> {
    const account = await this.resolve(id, studioId);
    if (dto.code && dto.code !== account.code) {
      await this.assertCodeAvailable(account.buildingId, dto.code);
    }
    const updated = await this.prisma.client.account.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code }),
        ...(dto.name && { name: dto.name }),
      },
      include: ACCOUNT_INCLUDE,
    });
    return mapAccountToResponse(updated);
  }

  async updateNota(id: string, studioId: string, dto: UpdateNotaIntegrativaDto): Promise<AccountResponseDto> {
    await this.resolve(id, studioId);
    const updated = await this.prisma.client.account.update({
      where: { id },
      data: { notaIntegrativa: dto.text ? { text: dto.text } : Prisma.DbNull },
      include: ACCOUNT_INCLUDE,
    });
    return mapAccountToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const account = await this.resolve(id, studioId);
    if (account._count.journalLines > 0) {
      throw new ConflictException('ACCOUNT_HAS_LINES');
    }
    const activeChildren = await this.prisma.client.account.count({
      where: { parentId: id, isActive: true },
    });
    if (activeChildren > 0) {
      throw new ConflictException('ACCOUNT_HAS_CHILDREN');
    }
    await this.prisma.client.account.update({ where: { id }, data: { isActive: false } });
  }

  // Seeds the default chart on an empty building; on an already-seeded chart
  // it only adds the default accounts still missing.
  async seed(studioId: string, buildingId: string): Promise<AccountResponseDto[]> {
    await this.assertBuildingInStudio(buildingId, studioId);
    const existing = await this.prisma.client.account.count({ where: { buildingId } });
    await this.prisma.client.$transaction(async (tx) => {
      if (existing === 0) {
        await seedDefaultChart(tx, buildingId);
      } else {
        await syncDefaultChart(tx, buildingId);
      }
    });
    return this.list(studioId, { buildingId });
  }

  private async assertCodeAvailable(buildingId: string, code: string): Promise<void> {
    const existing = await this.prisma.client.account.findFirst({ where: { buildingId, code } });
    if (existing) {
      throw new ConflictException('ACCOUNT_CODE_EXISTS');
    }
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }

  private async resolve(id: string, studioId: string): Promise<AccountWithCounts & { building: { studioId: string } }> {
    const account = await this.prisma.client.account.findUnique({
      where: { id },
      include: { ...ACCOUNT_INCLUDE, building: { select: { studioId: true } } },
    });
    if (!account || account.building.studioId !== studioId || !account.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return account;
  }
}
