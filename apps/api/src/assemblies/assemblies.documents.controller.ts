import { Controller, Req, Res, Param, Body } from '@nestjs/common';
import { Request, Response } from 'express';
import { Readable } from 'stream';
import { ControllerDefine, GenerateConvocationDto, GenerateMinutesDto } from '@civicozero/shared';
import { AssembliesDocumentsService } from './assemblies.documents.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

@PlanFeature('moduleAssemblies')
@Controller('assemblies')
export class AssembliesDocumentsController {
  constructor(private readonly documentsService: AssembliesDocumentsService) {}

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/convocation/generate',
    summary: 'generate and download convocation pdf',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: GenerateConvocationDto,
    errors: [404, 409],
  })
  async generateConvocation(
    @Req() req: Request,
    @Res() res: Response,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: GenerateConvocationDto,
  ): Promise<void> {
    const pdfDoc = await this.documentsService.generateConvocationPdf(assemblyId, getUser(req), dto);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="convocazione.pdf"');
    (pdfDoc as unknown as Readable).pipe(res);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/convocation/send',
    summary: 'send convocation to all participants via email',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: GenerateConvocationDto,
    errors: [404, 409],
  })
  async sendConvocation(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: GenerateConvocationDto,
  ): Promise<void> {
    return this.documentsService.sendConvocation(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/minutes/generate',
    summary: 'generate and download minutes pdf',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: GenerateMinutesDto,
    errors: [404, 409],
  })
  async generateMinutes(
    @Req() req: Request,
    @Res() res: Response,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: GenerateMinutesDto,
  ): Promise<void> {
    const pdfDoc = await this.documentsService.generateMinutesPdf(assemblyId, getUser(req), dto);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="verbale.pdf"');
    (pdfDoc as unknown as Readable).pipe(res);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/minutes/send',
    summary: 'send minutes to all participants via email',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    request: GenerateMinutesDto,
    errors: [404, 409],
  })
  async sendMinutes(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Body() dto: GenerateMinutesDto,
  ): Promise<{ sent: number; skipped: number }> {
    return this.documentsService.sendMinutes(assemblyId, getUser(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':assemblyId/email-deliveries',
    summary: 'list email deliveries linked to this assembly',
    roles: ['admin', 'staff'],
    params: { assemblyId: { type: 'uuid', description: 'assembly id' } },
    errors: [404],
  })
  async listEmailDeliveries(@Req() req: Request, @Param('assemblyId') assemblyId: string): Promise<unknown> {
    return this.documentsService.listEmailDeliveries(assemblyId, getUser(req));
  }

  @ControllerDefine({
    method: 'POST',
    path: ':assemblyId/email-deliveries/:jobId/retry',
    summary: 'requeue a failed email delivery for this assembly',
    roles: ['admin', 'staff'],
    params: {
      assemblyId: { type: 'uuid', description: 'assembly id' },
      jobId: { type: 'uuid', description: 'email job id' },
    },
    errors: [400, 404],
  })
  async retryEmailDelivery(
    @Req() req: Request,
    @Param('assemblyId') assemblyId: string,
    @Param('jobId') jobId: string,
  ): Promise<{ message: string }> {
    return this.documentsService.retryEmailDelivery(assemblyId, jobId, getUser(req));
  }
}
