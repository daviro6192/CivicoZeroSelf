import { Controller, Req, Res, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import { Readable } from 'node:stream';
import { ControllerDefine, QuadroAcQueryDto, QuadroAcResponseDto } from '@civicozero/shared';
import { QuadroAcService } from './quadro-ac.service';
import { QuadroAcPdfService } from './quadro-ac.pdf.service';
import { PrismaService } from '../prisma/prisma.service';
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
@Controller('quadro-ac')
export class QuadroAcController {
  constructor(
    private readonly service: QuadroAcService,
    private readonly pdfService: QuadroAcPdfService,
    private readonly prisma: PrismaService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'studio-global quadro AC scan: suppliers above the threshold, utilities excluded',
    roles: ['admin', 'staff'],
    response: QuadroAcResponseDto,
  })
  async getReport(@Req() req: Request, @Query() query: QuadroAcQueryDto): Promise<QuadroAcResponseDto> {
    return this.service.getReport(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'pdf',
    summary: 'download the studio-global quadro AC report as pdf',
    roles: ['admin', 'staff'],
  })
  async pdf(@Req() req: Request, @Query() query: QuadroAcQueryDto, @Res() res: Response): Promise<void> {
    const studioId = getStudioId(req);
    const report = await this.service.getReport(studioId, query);
    const studio = await this.prisma.client.studio.findUnique({ where: { id: studioId }, select: { name: true } });
    const buffer = await this.pdfService.generateBuffer(report, studio?.name ?? '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="quadro-ac-${String(query.year)}.pdf"`);
    res.setHeader('Content-Length', String(buffer.length));
    Readable.from(buffer).pipe(res);
  }
}
