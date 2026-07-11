import { Controller, Req, Param, Body, Query, Res, StreamableFile } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ControllerDefine,
  GenerateAnnualReportDto,
  UpdateAnnualReportDto,
  ApproveAnnualReportDto,
  ListAnnualReportsQueryDto,
  AnnualReportResponseDto,
  ExpenseDistributionDto,
  PaginatedResponseDto,
} from '@civicozero/shared';
import { AnnualReportsService } from './annual-reports.service';
import { AnnualReportPdfService } from './annual-reports.pdf.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('annual-reports')
export class AnnualReportsController {
  constructor(
    private readonly service: AnnualReportsService,
    private readonly pdfService: AnnualReportPdfService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list annual reports with pagination and filters',
    roles: ['admin', 'staff'],
    response: AnnualReportResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListAnnualReportsQueryDto,
  ): Promise<PaginatedResponseDto<AnnualReportResponseDto>> {
    return this.service.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'generate',
    summary: 'generate an annual report draft from transactions',
    roles: ['admin'],
    errors: [400, 404, 409],
  })
  async generate(@Req() req: Request, @Body() dto: GenerateAnnualReportDto): Promise<AnnualReportResponseDto> {
    return this.service.generate(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':reportId',
    summary: 'get annual report detail with budget comparison',
    roles: ['admin', 'staff'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404],
  })
  async get(@Req() req: Request, @Param('reportId') reportId: string): Promise<AnnualReportResponseDto> {
    return this.service.get(reportId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':reportId',
    summary: 'update annual report draft (notes and categories)',
    roles: ['admin'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('reportId') reportId: string,
    @Body() dto: UpdateAnnualReportDto,
  ): Promise<AnnualReportResponseDto> {
    return this.service.update(reportId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':reportId/approve',
    summary: 'approve a draft annual report linking it to an assembly',
    roles: ['admin'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404, 409],
  })
  async approve(
    @Req() req: Request,
    @Param('reportId') reportId: string,
    @Body() dto: ApproveAnnualReportDto,
  ): Promise<AnnualReportResponseDto> {
    return this.service.approve(reportId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':reportId',
    summary: 'delete a draft annual report',
    roles: ['admin'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('reportId') reportId: string): Promise<void> {
    return this.service.delete(reportId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'GET',
    path: ':reportId/pdf',
    summary: 'export annual report as pdf',
    roles: ['admin', 'staff'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404],
  })
  async exportPdf(
    @Req() req: Request,
    @Param('reportId') reportId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { building, report } = await this.service.getForPdf(reportId, getStudioId(req));
    const slug = building.name.toLowerCase().replace(/\s+/g, '_');
    const filename = `rendiconto_${slug}_${String(report.year)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    const pdfStream = await this.pdfService.generate(building, report, getStudioId(req));
    return new StreamableFile(pdfStream);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':reportId/distribution',
    summary: 'get expense distribution per condomino based on millesimi',
    roles: ['admin', 'staff'],
    params: { reportId: { type: 'uuid', description: 'annual report id' } },
    errors: [404],
  })
  async distribution(@Req() req: Request, @Param('reportId') reportId: string): Promise<ExpenseDistributionDto[]> {
    return this.service.getDistribution(reportId, getStudioId(req));
  }
}
