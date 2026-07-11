import { Controller, Req, Res, Param, Body, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import { Readable } from 'node:stream';
import {
  ControllerDefine,
  GenerateCuDto,
  CuQueryDto,
  CuCertificationDto,
  SendCuDto,
  SendCuResponseDto,
} from '@civicozero/shared';
import { CuService } from './cu.service';
import { CuPdfService } from './cu.pdf.service';
import { CuSendService } from './cu.send.service';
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
@Controller('cu')
export class CuController {
  constructor(
    private readonly cuService: CuService,
    private readonly pdfService: CuPdfService,
    private readonly sendService: CuSendService,
  ) {}

  @ControllerDefine({
    method: 'POST',
    path: 'generate',
    summary: 'aggregate the withholdings of the year per supplier into certificazioni uniche',
    roles: ['admin', 'staff'],
    request: GenerateCuDto,
    response: CuCertificationDto,
    errors: [404],
  })
  async generate(@Req() req: Request, @Body() dto: GenerateCuDto): Promise<CuCertificationDto[]> {
    return this.cuService.generate(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list the certificazioni uniche of a building and year',
    roles: ['admin', 'staff'],
    response: CuCertificationDto,
    errors: [404],
  })
  async list(@Req() req: Request, @Query() query: CuQueryDto): Promise<CuCertificationDto[]> {
    return this.cuService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'export',
    summary: 'download the .cu text export of the year',
    roles: ['admin', 'staff'],
    errors: [404],
  })
  async export(@Req() req: Request, @Query() query: CuQueryDto, @Res() res: Response): Promise<void> {
    const { content, fileName } = await this.cuService.getExport(getStudioId(req), query);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(content);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'send',
    summary: 'email the certificazioni uniche of the year to the suppliers, tracking the send date',
    roles: ['admin', 'staff'],
    request: SendCuDto,
    response: SendCuResponseDto,
    errors: [404],
  })
  async send(@Req() req: Request, @Body() dto: SendCuDto): Promise<SendCuResponseDto> {
    return this.sendService.sendAll(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':cuId/pdf',
    summary: 'download the certification pdf for a single supplier',
    roles: ['admin', 'staff'],
    params: { cuId: { type: 'uuid', description: 'certification id' } },
    errors: [404],
  })
  async pdf(@Req() req: Request, @Param('cuId') cuId: string, @Res() res: Response): Promise<void> {
    const { data, studioName } = await this.cuService.getPdfData(cuId, getStudioId(req));
    const buffer = await this.pdfService.generateBuffer(data, studioName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="cu-${String(data.year)}.pdf"`);
    res.setHeader('Content-Length', String(buffer.length));
    Readable.from(buffer).pipe(res);
  }
}
