import { Controller, Req, Param, Body, Query, Res, StreamableFile } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ControllerDefine,
  CreateCondominoDto,
  UpdateCondominoDto,
  ListCondominiQueryDto,
  InviteCondominoDto,
  CondominoResponseDto,
  CondominoIbanDto,
  CondominoSummaryDto,
  PaginatedResponseDto,
  ListRatesQueryDto,
  RateResponseDto,
  BulkCreateCondominoDto,
  BulkCreateCondominoResponseDto,
} from '@civicozero/shared';
import { CondominiService } from './condomini.service';
import { CondominiPdfService } from './condomini.pdf.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('condomini')
export class CondominiController {
  constructor(
    private readonly condominiService: CondominiService,
    private readonly pdfService: CondominiPdfService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'list condomini with pagination, search and filters',
    roles: ['admin', 'staff'],
    response: CondominoSummaryDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListCondominiQueryDto,
  ): Promise<PaginatedResponseDto<CondominoSummaryDto>> {
    return this.condominiService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new condomino with optional invite',
    roles: ['admin', 'staff'],
    request: CreateCondominoDto,
    response: CondominoResponseDto,
    errors: [400, 404, 409],
  })
  async create(@Req() req: Request, @Body() dto: CreateCondominoDto): Promise<CondominoResponseDto> {
    return this.condominiService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'bulk',
    summary: 'bulk create condomini from parsed spreadsheet',
    roles: ['admin'],
    request: BulkCreateCondominoDto,
    response: BulkCreateCondominoResponseDto,
    errors: [400, 404],
  })
  async createBulk(@Req() req: Request, @Body() dto: BulkCreateCondominoDto): Promise<BulkCreateCondominoResponseDto> {
    return this.condominiService.createBulk(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'me/ibans',
    summary: 'get IBANs of the currently logged-in condomino',
    roles: ['condomino'],
    response: CondominoIbanDto,
  })
  async getMyIbans(@Req() req: Request): Promise<CondominoIbanDto[]> {
    const user = req.user as AuthenticatedUser;
    return this.condominiService.getOwnIbans(user);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'export/registro/:buildingId',
    summary: 'export registro anagrafe condominiale as pdf',
    roles: ['admin', 'staff'],
    params: { buildingId: { type: 'uuid', description: 'building id' } },
    errors: [404],
  })
  async exportRegistro(
    @Req() req: Request,
    @Param('buildingId') buildingId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const studioId = getStudioId(req);
    const { building, condomini } = await this.condominiService.getDataForExport(buildingId, studioId);

    const rows = condomini.map((c) => {
      const firstAssignment = c.unitCondomini[0];
      return {
        lastName: c.user.lastName,
        firstName: c.user.firstName,
        codiceFiscale: c.codiceFiscale,
        dateOfBirth: c.dateOfBirth,
        placeOfBirth: c.placeOfBirth,
        residenza: c.residenza,
        titolo: firstAssignment?.titolo ?? null,
        unitNumber: firstAssignment?.unit.number ?? '',
        millesimi: Number(firstAssignment?.unit.millesimi ?? 0),
      };
    });

    const slug = building.name
      .replace(/[";\\:\r\n]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    const filename = `registro-anagrafe-${slug}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    const pdfStream = await this.pdfService.generate(building, rows, studioId);
    return new StreamableFile(pdfStream);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':condominoId',
    summary: 'get condomino detail',
    roles: ['admin', 'staff', 'condomino'],
    params: { condominoId: { type: 'uuid', description: 'condomino id' } },
    response: CondominoResponseDto,
    errors: [403, 404],
  })
  async get(@Req() req: Request, @Param('condominoId') condominoId: string): Promise<CondominoResponseDto> {
    return this.condominiService.get(condominoId, req.user as AuthenticatedUser);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':condominoId',
    summary: 'update condomino data',
    roles: ['admin', 'staff'],
    params: { condominoId: { type: 'uuid', description: 'condomino id' } },
    request: UpdateCondominoDto,
    response: CondominoResponseDto,
    errors: [404],
  })
  async update(
    @Req() req: Request,
    @Param('condominoId') condominoId: string,
    @Body() dto: UpdateCondominoDto,
  ): Promise<CondominoResponseDto> {
    return this.condominiService.update(condominoId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':condominoId',
    summary: 'deactivate a condomino (soft delete)',
    roles: ['admin'],
    params: { condominoId: { type: 'uuid', description: 'condomino id' } },
    errors: [404],
  })
  async delete(@Req() req: Request, @Param('condominoId') condominoId: string): Promise<{ message: string }> {
    await this.condominiService.delete(condominoId, getStudioId(req));
    return { message: 'Condomino deactivated' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':condominoId/invite',
    summary: 'send or resend condomino invite',
    roles: ['admin', 'staff'],
    params: { condominoId: { type: 'uuid', description: 'condomino id' } },
    request: InviteCondominoDto,
    errors: [404],
  })
  async invite(
    @Req() req: Request,
    @Param('condominoId') condominoId: string,
    @Body() dto: InviteCondominoDto,
  ): Promise<{ message: string; qrCode?: string }> {
    return this.condominiService.invite(condominoId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':condominoId/rates',
    summary: 'get rates for a condomino',
    roles: ['admin', 'staff', 'condomino'],
    params: { condominoId: { type: 'uuid', description: 'condomino id' } },
    response: RateResponseDto,
    errors: [403, 404],
  })
  async getRates(
    @Req() req: Request,
    @Param('condominoId') condominoId: string,
    @Query() query: ListRatesQueryDto,
  ): Promise<PaginatedResponseDto<RateResponseDto>> {
    return this.condominiService.getRates(condominoId, req.user as AuthenticatedUser, query);
  }
}
