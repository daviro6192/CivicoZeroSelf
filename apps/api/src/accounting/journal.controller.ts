import { Controller, Req, Param, Body, Query } from '@nestjs/common';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateJournalEntryDto,
  JournalEntryResponseDto,
  ListJournalEntriesQueryDto,
  ReverseJournalEntryDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { JournalService } from './journal.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@PlanFeature('moduleFinance')
@Controller('accounting/journal')
export class JournalController {
  constructor(private readonly journalService: JournalService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list journal entries (prima nota) with pagination and filters',
    roles: ['admin', 'staff'],
    response: JournalEntryResponseDto,
    errors: [404],
  })
  async list(
    @Req() req: Request,
    @Query() query: ListJournalEntriesQueryDto,
  ): Promise<PaginatedResponseDto<JournalEntryResponseDto>> {
    return this.journalService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'post a manual journal entry with balanced debit and credit lines',
    roles: ['admin', 'staff'],
    request: CreateJournalEntryDto,
    response: JournalEntryResponseDto,
    errors: [400, 404],
  })
  async post(@Req() req: Request, @Body() dto: CreateJournalEntryDto): Promise<JournalEntryResponseDto> {
    return this.journalService.post(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':entryId',
    summary: 'get journal entry detail with lines',
    roles: ['admin', 'staff'],
    params: { entryId: { type: 'uuid', description: 'journal entry id' } },
    response: JournalEntryResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('entryId') entryId: string): Promise<JournalEntryResponseDto> {
    return this.journalService.get(entryId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':entryId/lock',
    summary: 'lock a journal entry making it immutable',
    roles: ['admin'],
    params: { entryId: { type: 'uuid', description: 'journal entry id' } },
    response: JournalEntryResponseDto,
    errors: [404, 409],
  })
  async lock(@Req() req: Request, @Param('entryId') entryId: string): Promise<JournalEntryResponseDto> {
    return this.journalService.lock(entryId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':entryId/reverse',
    summary: 'reverse a journal entry with a storno entry (swapped debit/credit)',
    roles: ['admin'],
    params: { entryId: { type: 'uuid', description: 'journal entry id' } },
    request: ReverseJournalEntryDto,
    response: JournalEntryResponseDto,
    errors: [404, 409],
  })
  async reverse(
    @Req() req: Request,
    @Param('entryId') entryId: string,
    @Body() dto: ReverseJournalEntryDto,
  ): Promise<JournalEntryResponseDto> {
    return this.journalService.reverse(entryId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':entryId',
    summary: 'delete an unlocked, non-reversed journal entry',
    roles: ['admin'],
    params: { entryId: { type: 'uuid', description: 'journal entry id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('entryId') entryId: string): Promise<{ message: string }> {
    await this.journalService.delete(entryId, getStudioId(req));
    return { message: 'Journal entry deleted' };
  }
}
