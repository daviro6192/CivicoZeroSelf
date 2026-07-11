import { Controller, Req, Body } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, AssemblyResponseDto, CreateAssemblyFromDocumentDto } from '@civicozero/shared';
import { AssembliesService } from './assemblies.service';
import { AuthenticatedUser } from '../auth/types';
import { PlanFeature } from '../auth/guards/plan-feature.decorator';

@PlanFeature('moduleAssemblies')
@Controller('assemblies')
export class AssembliesFromDocumentController {
  constructor(private readonly service: AssembliesService) {}

  @ControllerDefine({
    method: 'POST',
    path: 'from-document',
    summary: 'create assembly draft from ai-extracted document with agenda items',
    roles: ['admin', 'staff'],
    request: CreateAssemblyFromDocumentDto,
    response: AssemblyResponseDto,
    errors: [400, 404, 409],
  })
  async createFromDocument(
    @Req() req: Request,
    @Body() dto: CreateAssemblyFromDocumentDto,
  ): Promise<AssemblyResponseDto> {
    return this.service.createFromDocument(req.user as AuthenticatedUser, dto);
  }
}
