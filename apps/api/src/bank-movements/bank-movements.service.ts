import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import type { BankMovement } from '@prisma/client';
import {
  BankMovementResponseDto,
  ListBankMovementsQueryDto,
  UpdateBankMovementDto,
  ImportBankStatementsResponseDto,
  ImportBankStatementFileResultDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { parseBankStatementFile, StatementFile } from './bank-statement.parser';
import { ParsedBankMovement, ParsedBankStatement, normalizeIban } from './bank-statement-shared';
import { MOVEMENT_INCLUDE, mapMovementToResponse } from './bank-movements.mappers';

interface BuildingRef {
  id: string;
  name: string;
}

interface ImportContext {
  studioId: string;
  importBatch: string;
  ibanIndex: Map<string, BuildingRef>;
  perBuilding: Map<string, { buildingId: string; buildingName: string; rows: number }>;
}

export function movementFingerprint(iban: string | undefined, movement: ParsedBankMovement): string {
  const key = [
    iban ?? '',
    movement.date,
    movement.amount.toFixed(2),
    movement.sign,
    movement.description.toLowerCase().replace(/\s+/g, ' ').trim(),
  ].join('|');
  return createHash('sha256').update(key).digest('hex');
}

// Header/format issues surface as the file-level error; order by specificity.
const HEADER_ERROR_CODES = ['AMOUNT_COLUMN_NOT_FOUND', 'DATE_COLUMN_NOT_FOUND', 'CSV_HEADER_NOT_FOUND'];

function pickImportError(warnings: string[]): string {
  for (const code of HEADER_ERROR_CODES) {
    if (warnings.includes(code)) {
      return code;
    }
  }
  return 'NO_MOVEMENT_ROWS';
}

function failedFileResult(fileName: string, error: string): ImportBankStatementFileResultDto {
  return { fileName, rows: 0, entrate: 0, uscite: 0, duplicates: 0, error };
}

// Compute the effective fields of a patched movement (sign and iban are immutable).
function applyMovementPatch(movement: BankMovement, dto: UpdateBankMovementDto): ParsedBankMovement {
  return {
    date: dto.date ?? movement.date.toISOString().slice(0, 10),
    amount: dto.amount ?? Number(movement.amount),
    sign: movement.sign,
    description: dto.description?.trim() || movement.description,
  };
}

@Injectable()
export class BankMovementsService {
  constructor(private readonly prisma: PrismaService) {}

  async importStatements(studioId: string, files: StatementFile[]): Promise<ImportBankStatementsResponseDto> {
    if (files.length === 0) {
      throw new BadRequestException('FILES_REQUIRED');
    }
    const context: ImportContext = {
      studioId,
      importBatch: randomUUID(),
      ibanIndex: await this.buildIbanIndex(studioId),
      perBuilding: new Map(),
    };
    const results: ImportBankStatementFileResultDto[] = [];
    for (const file of files) {
      results.push(await this.importFile(context, file));
    }
    const perBuilding = context.perBuilding;
    const ok = results.filter((r) => !r.error);
    return {
      results,
      summary: {
        files: results.length,
        rows: ok.reduce((sum, r) => sum + r.rows, 0),
        entrate: ok.reduce((sum, r) => sum + r.entrate, 0),
        uscite: ok.reduce((sum, r) => sum + r.uscite, 0),
        duplicates: ok.reduce((sum, r) => sum + r.duplicates, 0),
        unassigned: ok.filter((r) => !r.buildingId).reduce((sum, r) => sum + r.rows, 0),
        perBuilding: [...perBuilding.values()],
      },
    };
  }

  private async importFile(context: ImportContext, file: StatementFile): Promise<ImportBankStatementFileResultDto> {
    try {
      const parsed = await parseBankStatementFile(file);
      if (parsed.movements.length === 0) {
        return failedFileResult(file.originalname, pickImportError(parsed.warnings));
      }
      return await this.persistFile(context, file, parsed);
    } catch (err) {
      const error = err instanceof Error ? err.message : 'IMPORT_FAILED';
      return failedFileResult(file.originalname, error);
    }
  }

  private async persistFile(
    context: ImportContext,
    file: StatementFile,
    parsed: ParsedBankStatement,
  ): Promise<ImportBankStatementFileResultDto> {
    const building = parsed.iban ? context.ibanIndex.get(normalizeIban(parsed.iban)) : undefined;
    const fresh = await this.dedupe(context.studioId, parsed.iban, parsed.movements);
    await this.prisma.client.bankMovement.createMany({
      data: fresh.map(({ movement, fingerprint }) => ({
        date: new Date(movement.date),
        amount: movement.amount,
        sign: movement.sign,
        description: movement.description,
        counterpart: movement.counterpart,
        iban: parsed.iban,
        buildingId: building?.id ?? null,
        studioId: context.studioId,
        importBatch: context.importBatch,
        fileName: file.originalname,
        fingerprint,
      })),
      skipDuplicates: true,
    });
    this.trackBuildingRows(context, building, fresh.length);
    return {
      fileName: file.originalname,
      iban: parsed.iban,
      buildingId: building?.id,
      buildingName: building?.name,
      rows: fresh.length,
      entrate: fresh.filter(({ movement }) => movement.sign === 'entrata').length,
      uscite: fresh.filter(({ movement }) => movement.sign === 'uscita').length,
      duplicates: parsed.movements.length - fresh.length,
      warnings: parsed.warnings.length > 0 ? parsed.warnings : undefined,
    };
  }

  private trackBuildingRows(context: ImportContext, building: BuildingRef | undefined, rows: number): void {
    if (!building || rows <= 0) {
      return;
    }
    const entry = context.perBuilding.get(building.id) ?? {
      buildingId: building.id,
      buildingName: building.name,
      rows: 0,
    };
    entry.rows += rows;
    context.perBuilding.set(building.id, entry);
  }

  private async dedupe(
    studioId: string,
    iban: string | undefined,
    movements: ParsedBankMovement[],
  ): Promise<{ movement: ParsedBankMovement; fingerprint: string }[]> {
    const withFingerprint = movements.map((movement) => ({
      movement,
      fingerprint: movementFingerprint(iban, movement),
    }));
    const existing = await this.prisma.client.bankMovement.findMany({
      where: { studioId, fingerprint: { in: withFingerprint.map(({ fingerprint }) => fingerprint) } },
      select: { fingerprint: true },
    });
    const known = new Set(existing.map((row) => row.fingerprint));
    const seen = new Set<string>();
    return withFingerprint.filter(({ fingerprint }) => {
      if (known.has(fingerprint) || seen.has(fingerprint)) {
        return false;
      }
      seen.add(fingerprint);
      return true;
    });
  }

  private async buildIbanIndex(studioId: string): Promise<Map<string, BuildingRef>> {
    const buildings = await this.prisma.client.building.findMany({
      where: { studioId, isActive: true },
      select: { id: true, name: true, iban: true },
    });
    const index = new Map<string, BuildingRef>();
    for (const building of buildings) {
      if (building.iban) {
        index.set(normalizeIban(building.iban), { id: building.id, name: building.name });
      }
    }
    return index;
  }

  async list(
    studioId: string,
    query: ListBankMovementsQueryDto,
  ): Promise<PaginatedResponseDto<BankMovementResponseDto>> {
    const where = {
      studioId,
      ...(query.unassigned ? { buildingId: null } : {}),
      ...(query.buildingId && !query.unassigned ? { buildingId: query.buildingId } : {}),
      ...(query.reconciled !== undefined && { reconciled: query.reconciled }),
      ...(query.sign && { sign: query.sign }),
    };
    const [items, total] = await Promise.all([
      this.prisma.client.bankMovement.findMany({
        where,
        include: MOVEMENT_INCLUDE,
        ...paginateQuery(query),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.client.bankMovement.count({ where }),
    ]);
    return {
      data: items.map(mapMovementToResponse),
      meta: buildPaginationMeta(total, query),
    } as PaginatedResponseDto<BankMovementResponseDto>;
  }

  async assign(id: string, studioId: string, buildingId: string): Promise<BankMovementResponseDto> {
    const movement = await this.resolve(id, studioId);
    if (movement.reconciled) {
      throw new ConflictException('MOVEMENT_RECONCILED');
    }
    await this.assertBuildingInStudio(buildingId, studioId);
    const updated = await this.prisma.client.bankMovement.update({
      where: { id },
      data: { buildingId },
      include: MOVEMENT_INCLUDE,
    });
    return mapMovementToResponse(updated);
  }

  async update(id: string, studioId: string, dto: UpdateBankMovementDto): Promise<BankMovementResponseDto> {
    const movement = await this.resolve(id, studioId);
    if (movement.reconciled) {
      throw new ConflictException('MOVEMENT_RECONCILED');
    }
    const next = applyMovementPatch(movement, dto);
    const fingerprint = movementFingerprint(movement.iban ?? undefined, next);
    const updated = await this.prisma.client.bankMovement.update({
      where: { id },
      data: { date: new Date(next.date), amount: next.amount, description: next.description, fingerprint },
      include: MOVEMENT_INCLUDE,
    });
    return mapMovementToResponse(updated);
  }

  async delete(id: string, studioId: string): Promise<void> {
    const movement = await this.resolve(id, studioId);
    if (movement.reconciled) {
      throw new ConflictException('MOVEMENT_RECONCILED');
    }
    await this.prisma.client.bankMovement.delete({ where: { id } });
  }

  private async resolve(id: string, studioId: string): Promise<BankMovement> {
    const movement = await this.prisma.client.bankMovement.findUnique({ where: { id } });
    if (!movement || movement.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return movement;
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }
}
