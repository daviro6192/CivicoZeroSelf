import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  CreateJournalEntryDto,
  JournalEntryResponseDto,
  ListJournalEntriesQueryDto,
  ReverseJournalEntryDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  computeFiscalYear,
} from '@civicozero/shared';
import { JournalSourceType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ENTRY_INCLUDE, EntryWithLines, mapEntryToResponse } from './accounting.mappers';

export type JournalClient =
  | PrismaService['client']
  | Parameters<Parameters<PrismaService['client']['$transaction']>[0]>[0];

export interface PostLineInput {
  accountId: string;
  debit?: number;
  credit?: number;
}

export interface PostEntryArgs {
  buildingId: string;
  date: Date;
  description: string;
  fiscalYear: number;
  sourceType: JournalSourceType;
  sourceId?: string;
  reversalOfId?: string;
  lockedAt?: Date;
  lines: PostLineInput[];
}

interface NormalizedLine {
  accountId: string;
  debit: number;
  credit: number;
}

function toCents(amount: number | undefined): number {
  return Math.round((amount ?? 0) * 100);
}

export function normalizeLines(lines: PostLineInput[]): NormalizedLine[] {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new BadRequestException('ENTRY_REQUIRES_TWO_LINES');
  }
  let totalDebit = 0;
  let totalCredit = 0;
  const normalized = lines.map((line) => {
    const debit = toCents(line.debit);
    const credit = toCents(line.credit);
    if (debit < 0 || credit < 0) {
      throw new BadRequestException('NEGATIVE_AMOUNT');
    }
    if (debit > 0 === credit > 0) {
      throw new BadRequestException('LINE_REQUIRES_DEBIT_XOR_CREDIT');
    }
    totalDebit += debit;
    totalCredit += credit;
    return { accountId: line.accountId, debit: debit / 100, credit: credit / 100 };
  });
  if (totalDebit !== totalCredit) {
    throw new BadRequestException('UNBALANCED_ENTRY');
  }
  return normalized;
}

@Injectable()
export class JournalService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    studioId: string,
    query: ListJournalEntriesQueryDto,
  ): Promise<PaginatedResponseDto<JournalEntryResponseDto>> {
    await this.assertBuildingInStudio(query.buildingId, studioId);
    const where = {
      buildingId: query.buildingId,
      ...(query.fiscalYear !== undefined && { fiscalYear: query.fiscalYear }),
      ...(query.sourceType && { sourceType: query.sourceType }),
      ...(query.accountId && { lines: { some: { accountId: query.accountId } } }),
    };
    const [items, total] = await Promise.all([
      this.prisma.client.journalEntry.findMany({
        where,
        include: ENTRY_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.client.journalEntry.count({ where }),
    ]);
    const data = items.map(mapEntryToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<JournalEntryResponseDto>;
  }

  async get(id: string, studioId: string): Promise<JournalEntryResponseDto> {
    const entry = await this.resolve(id, studioId);
    return mapEntryToResponse(entry);
  }

  async post(studioId: string, dto: CreateJournalEntryDto): Promise<JournalEntryResponseDto> {
    const building = await this.resolveBuilding(dto.buildingId, studioId);
    const date = new Date(dto.date);
    const fiscalYear = dto.fiscalYear ?? computeFiscalYear(date, building.fiscalYearStartMonth);
    const entry = await this.postEntry(this.prisma.client, {
      buildingId: dto.buildingId,
      date,
      description: dto.description,
      fiscalYear,
      sourceType: 'manual',
      lines: dto.lines,
    });
    return mapEntryToResponse(entry);
  }

  async lock(id: string, studioId: string): Promise<JournalEntryResponseDto> {
    const entry = await this.resolve(id, studioId);
    if (entry.lockedAt) {
      throw new ConflictException('ALREADY_LOCKED');
    }
    const updated = await this.prisma.client.journalEntry.update({
      where: { id },
      data: { lockedAt: new Date() },
      include: ENTRY_INCLUDE,
    });
    return mapEntryToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const entry = await this.resolve(id, studioId);
    if (entry.lockedAt) {
      throw new ConflictException('ENTRY_LOCKED');
    }
    if (entry.reversedBy) {
      throw new ConflictException('ENTRY_REVERSED');
    }
    await this.prisma.client.journalEntry.delete({ where: { id } });
  }

  async reverse(id: string, studioId: string, dto: ReverseJournalEntryDto): Promise<JournalEntryResponseDto> {
    const entry = await this.resolve(id, studioId);
    if (entry.reversalOfId) {
      throw new ConflictException('CANNOT_REVERSE_REVERSAL');
    }
    if (entry.reversedBy) {
      throw new ConflictException('ALREADY_REVERSED');
    }
    const building = await this.resolveBuilding(entry.buildingId, studioId);
    const date = dto.date ? new Date(dto.date) : new Date();
    const reversal = await this.postEntry(this.prisma.client, {
      buildingId: entry.buildingId,
      date,
      description: dto.description ?? `Storno: ${entry.description}`,
      fiscalYear: computeFiscalYear(date, building.fiscalYearStartMonth),
      sourceType: entry.sourceType,
      sourceId: entry.sourceId ?? undefined,
      reversalOfId: entry.id,
      lines: entry.lines.map((line) => ({
        accountId: line.accountId,
        debit: Number(line.credit),
        credit: Number(line.debit),
      })),
    });
    return mapEntryToResponse(reversal);
  }

  // Core posting primitive, reusable inside external prisma transactions (rates, credit notes, ...).
  async postEntry(client: JournalClient, args: PostEntryArgs): Promise<EntryWithLines> {
    const lines = normalizeLines(args.lines);
    await this.assertPostableAccounts(client, args.buildingId, lines);
    return client.journalEntry.create({
      data: {
        buildingId: args.buildingId,
        date: args.date,
        description: args.description,
        fiscalYear: args.fiscalYear,
        sourceType: args.sourceType,
        sourceId: args.sourceId ?? null,
        reversalOfId: args.reversalOfId ?? null,
        lockedAt: args.lockedAt ?? null,
        lines: {
          create: lines.map((line) => ({
            accountId: line.accountId,
            debit: line.debit,
            credit: line.credit,
          })),
        },
      },
      include: ENTRY_INCLUDE,
    });
  }

  private async assertPostableAccounts(
    client: JournalClient,
    buildingId: string,
    lines: NormalizedLine[],
  ): Promise<void> {
    const accountIds = [...new Set(lines.map((line) => line.accountId))];
    const accounts = await client.account.findMany({
      where: { id: { in: accountIds }, buildingId, isActive: true },
      include: { _count: { select: { children: true } } },
    });
    if (accounts.length !== accountIds.length) {
      throw new NotFoundException('ACCOUNT_NOT_FOUND');
    }
    const groupAccount = accounts.find((account) => account._count.children > 0);
    if (groupAccount) {
      throw new BadRequestException('ACCOUNT_NOT_POSTABLE');
    }
  }

  private async resolveBuilding(
    buildingId: string,
    studioId: string,
  ): Promise<{ id: string; fiscalYearStartMonth: number }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    await this.resolveBuilding(buildingId, studioId);
  }

  private async resolve(id: string, studioId: string): Promise<EntryWithLines & { building: { studioId: string } }> {
    const entry = await this.prisma.client.journalEntry.findUnique({
      where: { id },
      include: { ...ENTRY_INCLUDE, building: { select: { studioId: true } } },
    });
    if (!entry || entry.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return entry;
  }
}
