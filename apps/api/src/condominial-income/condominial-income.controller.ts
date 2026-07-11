import { Controller, Req, Res, Body, Query, NotFoundException } from '@nestjs/common';
import { Request, Response } from 'express';
import { Readable } from 'node:stream';
import {
  ControllerDefine,
  CondominialIncomeQueryDto,
  CondominialIncomeResponseDto,
  IncomeLetterQueryDto,
  SendIncomeLettersDto,
  SendIncomeLettersResponseDto,
} from '@civicozero/shared';
import { CondominialIncomeService, toLetterData } from './condominial-income.service';
import { CondominialIncomePdfService } from './condominial-income.pdf.service';
import { CondominialIncomeSendService } from './condominial-income.send.service';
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
@Controller('condominial-income')
export class CondominialIncomeController {
  constructor(
    private readonly incomeService: CondominialIncomeService,
    private readonly pdfService: CondominialIncomePdfService,
    private readonly sendService: CondominialIncomeSendService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'summary',
    summary: 'common-parts income of the year with the millesimal split per unit',
    roles: ['admin', 'staff'],
    response: CondominialIncomeResponseDto,
    errors: [404],
  })
  async summary(@Req() req: Request, @Query() query: CondominialIncomeQueryDto): Promise<CondominialIncomeResponseDto> {
    return this.incomeService.getSummary(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'letter',
    summary: 'download the income certification letter pdf of a unit',
    roles: ['admin', 'staff'],
    errors: [404],
  })
  async letter(@Req() req: Request, @Query() query: IncomeLetterQueryDto, @Res() res: Response): Promise<void> {
    const context = await this.incomeService.getLetterContext(getStudioId(req), query);
    const row = context.rows.find((share) => share.unitId === query.unitId);
    if (!row || !row.condominoName) {
      throw new NotFoundException('UNIT_SHARE_NOT_FOUND');
    }
    const buffer = await this.pdfService.generateBuffer(
      toLetterData(context, row, query.year),
      context.building.studioName,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="redditi-${String(query.year)}-${row.unitNumber}.pdf"`);
    res.setHeader('Content-Length', String(buffer.length));
    Readable.from(buffer).pipe(res);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'send',
    summary: 'mass email the income certification letters to the condomini',
    roles: ['admin', 'staff'],
    request: SendIncomeLettersDto,
    response: SendIncomeLettersResponseDto,
    errors: [404],
  })
  async send(@Req() req: Request, @Body() dto: SendIncomeLettersDto): Promise<SendIncomeLettersResponseDto> {
    return this.sendService.sendAll(getStudioId(req), dto);
  }
}
