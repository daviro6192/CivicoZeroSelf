import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateCreditNoteDto,
  ListCreditNotesQueryDto,
  CreditNoteResponseDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { CreditNotesService } from './credit-notes.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('credit-notes')
export class CreditNotesController {
  constructor(private readonly service: CreditNotesService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list credit notes with pagination and filters',
    roles: ['admin', 'staff'],
    response: CreditNoteResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListCreditNotesQueryDto,
  ): Promise<PaginatedResponseDto<CreditNoteResponseDto>> {
    return this.service.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a credit note (auto generates transaction and updates rate if linked)',
    roles: ['admin', 'staff'],
    errors: [400, 404],
  })
  async create(@Req() req: Request, @Body() dto: CreateCreditNoteDto): Promise<CreditNoteResponseDto> {
    return this.service.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':noteId',
    summary: 'get credit note detail',
    roles: ['admin', 'staff'],
    params: { noteId: { type: 'uuid', description: 'credit note id' } },
    errors: [404],
  })
  async get(@Req() req: Request, @Param('noteId') noteId: string): Promise<CreditNoteResponseDto> {
    return this.service.get(noteId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':noteId/void',
    summary: 'void a credit note (soft delete) and revert linked transaction and rate',
    roles: ['admin'],
    params: { noteId: { type: 'uuid', description: 'credit note id' } },
    errors: [404, 409],
  })
  async void(@Req() req: Request, @Param('noteId') noteId: string): Promise<CreditNoteResponseDto> {
    return this.service.void(noteId, getStudioId(req));
  }
}
