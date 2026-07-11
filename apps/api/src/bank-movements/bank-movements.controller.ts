import { Controller, Req, Param, Body, Query, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import {
  ControllerDefine,
  BankMovementResponseDto,
  ListBankMovementsQueryDto,
  AssignBankMovementDto,
  UpdateBankMovementDto,
  ImportBankStatementsResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { BankMovementsService } from './bank-movements.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

const MAX_STATEMENT_FILES = 50;
const MAX_STATEMENT_SIZE_BYTES = 10 * 1024 * 1024;

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype?: string;
}

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleFinance')
@Controller('bank-movements')
export class BankMovementsController {
  constructor(private readonly bankMovementsService: BankMovementsService) {}

  @ControllerDefine({
    method: 'POST',
    path: 'import',
    summary: 'bulk import bank statements (multipart, field "files") with iban routing',
    roles: ['admin', 'staff'],
    response: ImportBankStatementsResponseDto,
    errors: [400],
  })
  @UseInterceptors(FilesInterceptor('files', MAX_STATEMENT_FILES, { limits: { fileSize: MAX_STATEMENT_SIZE_BYTES } }))
  async importStatements(
    @Req() req: Request,
    @UploadedFiles() files: MulterFile[] | undefined,
  ): Promise<ImportBankStatementsResponseDto> {
    return this.bankMovementsService.importStatements(getStudioId(req), files ?? []);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list bank movements (reconciliation queue) with filters',
    roles: ['admin', 'staff'],
    response: BankMovementResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListBankMovementsQueryDto,
  ): Promise<PaginatedResponseDto<BankMovementResponseDto>> {
    return this.bankMovementsService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':movementId/assign',
    summary: 'route an unassigned bank movement to a building',
    roles: ['admin', 'staff'],
    params: { movementId: { type: 'uuid', description: 'movement id' } },
    request: AssignBankMovementDto,
    response: BankMovementResponseDto,
    errors: [404, 409],
  })
  async assign(
    @Req() req: Request,
    @Param('movementId') movementId: string,
    @Body() dto: AssignBankMovementDto,
  ): Promise<BankMovementResponseDto> {
    return this.bankMovementsService.assign(movementId, getStudioId(req), dto.buildingId);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':movementId',
    summary: 'edit a non-reconciled bank movement (description, amount, date)',
    roles: ['admin', 'staff'],
    params: { movementId: { type: 'uuid', description: 'movement id' } },
    request: UpdateBankMovementDto,
    response: BankMovementResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('movementId') movementId: string,
    @Body() dto: UpdateBankMovementDto,
  ): Promise<BankMovementResponseDto> {
    return this.bankMovementsService.update(movementId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':movementId',
    summary: 'delete a non-reconciled bank movement',
    roles: ['admin'],
    params: { movementId: { type: 'uuid', description: 'movement id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('movementId') movementId: string): Promise<{ message: string }> {
    await this.bankMovementsService.delete(movementId, getStudioId(req));
    return { message: 'Bank movement deleted' };
  }
}
