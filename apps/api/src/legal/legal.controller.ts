import { Controller, Body, Param, Query } from '@nestjs/common';
import {
  ControllerDefine,
  CreateLegalDocumentDto,
  UpdateLegalDocumentDto,
  ListLegalDocumentsQueryDto,
  LegalDocumentResponseDto,
  SubProcessorResponseDto,
} from '@civicozero/shared';
import { LegalService } from './legal.service';
import { SUB_PROCESSORS } from './sub-processors';

@Controller('legal')
export class LegalController {
  constructor(private readonly legalService: LegalService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'documents',
    summary: 'list legal documents with pagination',
    roles: ['superuser'],
    response: LegalDocumentResponseDto,
  })
  async list(@Query() query: ListLegalDocumentsQueryDto): Promise<{ data: LegalDocumentResponseDto[]; meta: unknown }> {
    return this.legalService.list(query) as unknown as Promise<{ data: LegalDocumentResponseDto[]; meta: unknown }>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'documents/latest/:type',
    summary: 'get latest version of a legal document type',
    allAuthenticated: true,
    params: { type: { type: 'string', description: 'legal document type' } },
    response: LegalDocumentResponseDto,
    errors: [404],
  })
  async getLatest(@Param('type') type: string): Promise<LegalDocumentResponseDto> {
    return this.legalService.getLatest(type) as unknown as Promise<LegalDocumentResponseDto>;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'documents/:id',
    summary: 'get legal document by id',
    allAuthenticated: true,
    params: { id: { type: 'uuid', description: 'document id' } },
    response: LegalDocumentResponseDto,
    errors: [404],
  })
  async get(@Param('id') id: string): Promise<LegalDocumentResponseDto> {
    return this.legalService.get(id) as unknown as Promise<LegalDocumentResponseDto>;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'documents',
    summary: 'create new legal document version',
    roles: ['superuser'],
    request: CreateLegalDocumentDto,
    response: LegalDocumentResponseDto,
    errors: [409],
  })
  async create(@Body() dto: CreateLegalDocumentDto): Promise<LegalDocumentResponseDto> {
    return this.legalService.create(dto) as unknown as Promise<LegalDocumentResponseDto>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'documents/:id',
    summary: 'update legal document',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'document id' } },
    request: UpdateLegalDocumentDto,
    response: LegalDocumentResponseDto,
    errors: [404],
  })
  async update(@Param('id') id: string, @Body() dto: UpdateLegalDocumentDto): Promise<LegalDocumentResponseDto> {
    return this.legalService.update(id, dto) as unknown as Promise<LegalDocumentResponseDto>;
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'documents/:id',
    summary: 'delete legal document',
    roles: ['superuser'],
    params: { id: { type: 'uuid', description: 'document id' } },
    errors: [404],
  })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    await this.legalService.delete(id);
    return { message: 'Document deleted' };
  }

  @ControllerDefine({
    method: 'GET',
    path: 'sub-processors',
    summary: 'list data sub-processors',
    isPublic: true,
    response: SubProcessorResponseDto,
  })
  getSubProcessors(): SubProcessorResponseDto[] {
    return SUB_PROCESSORS as unknown as SubProcessorResponseDto[];
  }
}
