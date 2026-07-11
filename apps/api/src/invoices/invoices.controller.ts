import { Controller, Req, Param, Body, Query, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import {
  ControllerDefine,
  CreateInvoiceDto,
  UpdateInvoiceDto,
  MarkInvoicePaidDto,
  InvoiceResponseDto,
  ListInvoicesQueryDto,
  PaginatedResponseDto,
  CreateInvoiceFromDocumentDto,
  ImportInvoicesXmlDto,
  ImportInvoicesXmlResponseDto,
  AssignInvoiceSupplierDto,
  ConfirmInvoiceRitenutaDto,
} from '@civicozero/shared';
import { InvoicesService } from './invoices.service';
import { InvoicesImportService } from './invoices-import.service';
import { AuthenticatedUser } from '../auth/types';

const MAX_XML_FILES = 100;
const MAX_XML_SIZE_BYTES = 5 * 1024 * 1024;

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype?: string;
}

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

function getUserId(req: Request): string {
  return (req.user as AuthenticatedUser).id;
}

@Controller('invoices')
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
    private readonly importService: InvoicesImportService,
  ) {}

  @ControllerDefine({
    method: 'POST',
    path: 'import-xml',
    summary: 'bulk import fatturapa xml files (multipart, field "files")',
    roles: ['admin', 'staff'],
    request: ImportInvoicesXmlDto,
    response: ImportInvoicesXmlResponseDto,
    errors: [400, 404],
  })
  @UseInterceptors(FilesInterceptor('files', MAX_XML_FILES, { limits: { fileSize: MAX_XML_SIZE_BYTES } }))
  async importXml(
    @Req() req: Request,
    @UploadedFiles() files: MulterFile[] | undefined,
    @Body() dto: ImportInvoicesXmlDto,
  ): Promise<ImportInvoicesXmlResponseDto> {
    return this.importService.importXml(getStudioId(req), getUserId(req), dto.buildingId, files ?? []);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':invoiceId/assign-supplier',
    summary: 'assign or register the supplier of a suspended invoice',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    request: AssignInvoiceSupplierDto,
    errors: [400, 404, 409],
  })
  async assignSupplier(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: AssignInvoiceSupplierDto,
  ): Promise<{ message: string }> {
    await this.importService.assignSupplier(invoiceId, getStudioId(req), dto);
    return { message: 'Supplier assigned' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':invoiceId/unlock-duplicate',
    summary: 'unlock a potential duplicate invoice making it acquired',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    errors: [404, 409],
  })
  async unlockDuplicate(@Req() req: Request, @Param('invoiceId') invoiceId: string): Promise<{ message: string }> {
    await this.importService.unlockDuplicate(invoiceId, getStudioId(req));
    return { message: 'Invoice unlocked' };
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':invoiceId/ritenuta',
    summary: 'confirm or fix the invoice withholding rate (0, 4 or 20), recomputing the amount',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    request: ConfirmInvoiceRitenutaDto,
    errors: [400, 404, 409],
  })
  async confirmRitenuta(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: ConfirmInvoiceRitenutaDto,
  ): Promise<{ message: string }> {
    await this.importService.confirmRitenuta(invoiceId, getStudioId(req), dto);
    return { message: 'Ritenuta confirmed' };
  }

  @ControllerDefine({
    method: 'GET',
    summary: 'list invoices with filters',
    roles: ['admin', 'staff'],
    response: InvoiceResponseDto,
  })
  async list(
    @Req() req: Request,
    @Query() query: ListInvoicesQueryDto,
  ): Promise<PaginatedResponseDto<InvoiceResponseDto>> {
    return this.invoicesService.list(getStudioId(req), query);
  }

  @ControllerDefine({
    method: 'POST',
    summary: 'create a new invoice',
    roles: ['admin', 'staff'],
    request: CreateInvoiceDto,
    response: InvoiceResponseDto,
    errors: [400, 404, 409],
  })
  async create(@Req() req: Request, @Body() dto: CreateInvoiceDto): Promise<InvoiceResponseDto> {
    return this.invoicesService.create(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'POST',
    path: 'from-document',
    summary: 'create invoice from ai-extracted document, optionally creating supplier inline',
    roles: ['admin', 'staff'],
    request: CreateInvoiceFromDocumentDto,
    response: InvoiceResponseDto,
    errors: [400, 404, 409],
  })
  async createFromDocument(
    @Req() req: Request,
    @Body() dto: CreateInvoiceFromDocumentDto,
  ): Promise<InvoiceResponseDto> {
    return this.invoicesService.createFromDocument(getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':invoiceId',
    summary: 'get invoice detail',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    response: InvoiceResponseDto,
    errors: [404],
  })
  async get(@Req() req: Request, @Param('invoiceId') invoiceId: string): Promise<InvoiceResponseDto> {
    return this.invoicesService.get(invoiceId, getStudioId(req));
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':invoiceId',
    summary: 'update invoice (only if unpaid)',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    request: UpdateInvoiceDto,
    response: InvoiceResponseDto,
    errors: [404, 409],
  })
  async update(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: UpdateInvoiceDto,
  ): Promise<InvoiceResponseDto> {
    return this.invoicesService.update(invoiceId, getStudioId(req), dto);
  }

  @ControllerDefine({
    method: 'DELETE',
    path: ':invoiceId',
    summary: 'delete invoice (only if not yet paid)',
    roles: ['admin'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    errors: [404, 409],
  })
  async delete(@Req() req: Request, @Param('invoiceId') invoiceId: string): Promise<{ message: string }> {
    await this.invoicesService.delete(invoiceId, getStudioId(req));
    return { message: 'Invoice deleted' };
  }

  @ControllerDefine({
    method: 'POST',
    path: ':invoiceId/mark-paid',
    summary: 'mark invoice as paid and create matching transaction',
    roles: ['admin', 'staff'],
    params: { invoiceId: { type: 'uuid', description: 'invoice id' } },
    request: MarkInvoicePaidDto,
    response: InvoiceResponseDto,
    errors: [400, 404, 409],
  })
  async markPaid(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: MarkInvoicePaidDto,
  ): Promise<InvoiceResponseDto> {
    return this.invoicesService.markPaid(invoiceId, getStudioId(req), dto);
  }
}
