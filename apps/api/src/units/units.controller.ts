import {
  Controller,
  Req,
  Param,
  Body,
  Query,
  BadRequestException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateUnitDto,
  UpdateUnitDto,
  ListUnitsQueryDto,
  UnitResponseDto,
  AddUnitCondominoDto,
  UpdateUnitCondominoDto,
  TransferUnitDto,
  UnitOwnershipHistoryItemDto,
  UnitsImportResponseDto,
} from '@civicozero/shared';
import { UnitsService, UnitsListResponse } from './units.service';
import { UnitsTransferService } from './units.transfer.service';
import { UnitsImportService } from './units-import.service';
import { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../prisma/prisma.service';
import { resolveAccessContext } from '../auth/access-context';

const MAX_UNITS_IMPORT_FILE_SIZE = 10 * 1024 * 1024;

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype: string;
}

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

function getUserId(req: Request): string {
  return (req.user as AuthenticatedUser).id;
}

@Controller('units')
export class UnitsController {
  constructor(
    private readonly unitsService: UnitsService,
    private readonly unitsTransferService: UnitsTransferService,
    private readonly unitsImportService: UnitsImportService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list units with pagination, search and filters',
    roles: ['admin', 'staff', 'condomino'],
    response: UnitResponseDto,
  })
  async list(@Req() req: Request, @Query() query: ListUnitsQueryDto): Promise<UnitsListResponse> {
    const ctx = await resolveAccessContext(this.prisma, req);
    if (ctx.isCondomino && ctx.buildingId) {
      query.buildingId = ctx.buildingId;
    }
    return this.unitsService.list(ctx.studioId, query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new unit in a building',
    roles: ['admin', 'staff'],
    request: CreateUnitDto,
    response: UnitResponseDto,
    errors: [400, 404, 409],
  })
  async create(
    @Req() req: Request,
    @Query('buildingId') buildingId: string,
    @Body() dto: CreateUnitDto,
  ): Promise<UnitResponseDto> {
    return this.unitsService.create(buildingId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'import',
    summary: 'bulk import units into a building from a csv or xlsx file (multipart `file` field)',
    roles: ['admin', 'staff'],
    response: UnitsImportResponseDto,
    errors: [400, 404],
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UNITS_IMPORT_FILE_SIZE, files: 1 } }))
  async importUnits(
    @Req() req: Request,
    @Query('buildingId') buildingId: string,
    @UploadedFile() file: MulterFile | undefined,
  ): Promise<UnitsImportResponseDto> {
    if (!file) {
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'File mancante' });
    }
    return this.unitsImportService.importFromFile(buildingId, getStudioId(req), file);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':unitId',
    summary: 'get unit detail',
    roles: ['admin', 'staff'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    response: UnitResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('unitId') unitId: string): Promise<UnitResponseDto> {
    return this.unitsService.get(unitId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':unitId',
    summary: 'update unit data',
    roles: ['admin', 'staff'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    request: UpdateUnitDto,
    response: UnitResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('unitId') unitId: string,
    @Body() dto: UpdateUnitDto,
  ): Promise<UnitResponseDto> {
    return this.unitsService.update(unitId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':unitId',
    summary: 'delete a unit',
    roles: ['admin'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('unitId') unitId: string): Promise<{ message: string }> {
    await this.unitsService.delete(unitId, getStudioId(req));
    return { message: 'Unit deleted' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':unitId/condomini',
    summary: 'add a titolare (proprietario, affittuario, etc.) to a unit',
    roles: ['admin'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    request: AddUnitCondominoDto,
    response: UnitResponseDto,
    errors: [400, 404, 409],
  })
  async addCondomino(
    @Req() req: Request,
    @Param('unitId') unitId: string,
    @Body() dto: AddUnitCondominoDto,
  ): Promise<UnitResponseDto> {
    return this.unitsService.addCondomino(unitId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':unitId/condomini/:condominoId',
    summary: 'change titolo of a unit titolare',
    roles: ['admin'],
    params: {
      unitId: { type: 'uuid', description: 'unit id' },
      condominoId: { type: 'uuid', description: 'condomino id' },
    },
    request: UpdateUnitCondominoDto,
    response: UnitResponseDto,
    errors: [404],
  })
  async updateCondominoTitolo(
    @Req() req: Request,
    @Param('unitId') unitId: string,
    @Param('condominoId') condominoId: string,
    @Body() dto: UpdateUnitCondominoDto,
  ): Promise<UnitResponseDto> {
    return this.unitsService.updateCondominoTitolo(unitId, condominoId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':unitId/condomini/:condominoId',
    summary: 'remove a titolare from a unit',
    roles: ['admin'],
    params: {
      unitId: { type: 'uuid', description: 'unit id' },
      condominoId: { type: 'uuid', description: 'condomino id' },
    },
    response: UnitResponseDto,
    errors: [404],
  })
  async removeCondomino(
    @Req() req: Request,
    @Param('unitId') unitId: string,
    @Param('condominoId') condominoId: string,
  ): Promise<UnitResponseDto> {
    return this.unitsService.removeCondomino(unitId, condominoId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':unitId/transfer',
    summary: 'transfer unit ownership to another condomino, tracked in history',
    roles: ['admin'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    request: TransferUnitDto,
    response: UnitResponseDto,
    errors: [400, 404, 409],
  })
  async transfer(
    @Req() req: Request,
    @Param('unitId') unitId: string,
    @Body() dto: TransferUnitDto,
  ): Promise<UnitResponseDto> {
    return this.unitsTransferService.transfer(unitId, getStudioId(req), getUserId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':unitId/ownership-history',
    summary: 'list ownership transfers history for a unit',
    roles: ['admin', 'staff'],
    params: { unitId: { type: 'uuid', description: 'unit id' } },
    response: UnitOwnershipHistoryItemDto,
    errors: [404],
  })
  async ownershipHistory(@Req() req: Request, @Param('unitId') unitId: string): Promise<UnitOwnershipHistoryItemDto[]> {
    return this.unitsTransferService.getOwnershipHistory(unitId, getStudioId(req));
  }
}
