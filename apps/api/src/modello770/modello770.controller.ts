import { Controller, Req, Res, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import { ControllerDefine, Modello770QueryDto, Modello770ResponseDto } from '@civicozero/shared';
import { Modello770Service } from './modello770.service';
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
@Controller('modello770')
export class Modello770Controller {
  constructor(private readonly service: Modello770Service) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'modello 770 prospetto: quadro ST from f24 models with saldo-zero check',
    roles: ['admin', 'staff'],
    response: Modello770ResponseDto,
    errors: [404],
  })
  async getProspetto(@Req() req: Request, @Query() query: Modello770QueryDto): Promise<Modello770ResponseDto> {
    return this.service.getProspetto(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'export',
    summary: 'download the modello 770 .txt export',
    roles: ['admin', 'staff'],
    errors: [404],
  })
  async export(@Req() req: Request, @Query() query: Modello770QueryDto, @Res() res: Response): Promise<void> {
    const { content, fileName } = await this.service.getExport(getStudioId(req), query);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(content);
  }
}
