import { Injectable, NotFoundException, ConflictException, BadRequestException, HttpException } from '@nestjs/common';
import {
  ImportInvoicesXmlResponseDto,
  ImportInvoiceXmlResultDto,
  InvoiceState,
  AssignInvoiceSupplierDto,
  ConfirmInvoiceRitenutaDto,
  computeFiscalYear,
  RITENUTA_TYPES,
} from '@civicozero/shared';
import { PrismaService, TxClient } from '../prisma/prisma.service';
import { DocumentsService } from '../documents/documents.service';
import { parseFatturaPA, ParsedFatturaDocument, ParsedFatturaSupplier } from './fatturapa.parser';
import { confirmInvoiceRitenuta } from './invoices-ritenuta';

export interface XmlUploadFile {
  buffer: Buffer;
  originalname: string;
  size: number;
  mimetype?: string;
}

interface MatchedSupplier {
  id: string;
  ritenutaType: number;
}

interface BuildingContext {
  id: string;
  fiscalYearStartMonth: number;
}

function resolveRitenutaType(document: ParsedFatturaDocument, supplier: MatchedSupplier | null): number | null {
  if (document.ritenutaAliquota !== undefined) {
    return Math.round(document.ritenutaAliquota);
  }
  if (document.ritenutaAmount !== undefined && supplier) {
    return supplier.ritenutaType;
  }
  return null;
}

function errorCode(err: unknown): string {
  if (err instanceof HttpException) {
    return err.message;
  }
  return 'IMPORT_FAILED';
}

@Injectable()
export class InvoicesImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: DocumentsService,
  ) {}

  async importXml(
    studioId: string,
    userId: string,
    buildingId: string,
    files: XmlUploadFile[],
  ): Promise<ImportInvoicesXmlResponseDto> {
    if (files.length === 0) {
      throw new BadRequestException('FILES_REQUIRED');
    }
    const building = await this.resolveBuilding(buildingId, studioId);
    const results: ImportInvoiceXmlResultDto[] = [];
    for (const file of files) {
      results.push(...(await this.importFile(studioId, userId, building, file)));
    }
    return {
      results,
      summary: {
        total: results.length,
        acquired: results.filter((r) => r.outcome === 'acquired').length,
        suspended: results.filter((r) => r.outcome === 'suspended').length,
        duplicate: results.filter((r) => r.outcome === 'duplicate').length,
        errors: results.filter((r) => r.outcome === 'error').length,
      },
    };
  }

  private async importFile(
    studioId: string,
    userId: string,
    building: BuildingContext,
    file: XmlUploadFile,
  ): Promise<ImportInvoiceXmlResultDto[]> {
    try {
      const parsed = parseFatturaPA(file.buffer.toString('utf8'));
      const supplier = await this.matchSupplier(studioId, parsed.supplier);
      const document = await this.documents.upload(
        studioId,
        userId,
        { name: file.originalname, category: 'altro', buildingId: building.id },
        file,
      );
      const results: ImportInvoiceXmlResultDto[] = [];
      for (const doc of parsed.documents) {
        results.push(
          await this.persistInvoice({
            building,
            rawSupplier: parsed.supplier,
            supplier,
            document: doc,
            xmlDocumentId: document.id,
            fileName: file.originalname,
          }),
        );
      }
      return results;
    } catch (err) {
      return [{ fileName: file.originalname, outcome: 'error', error: errorCode(err) }];
    }
  }

  private async persistInvoice(args: {
    building: BuildingContext;
    rawSupplier: ParsedFatturaSupplier;
    supplier: MatchedSupplier | null;
    document: ParsedFatturaDocument;
    xmlDocumentId: string;
    fileName: string;
  }): Promise<ImportInvoiceXmlResultDto> {
    const { building, rawSupplier, supplier, document, xmlDocumentId, fileName } = args;
    try {
      const issueDate = new Date(document.issueDate);
      const fiscalYear = computeFiscalYear(issueDate, building.fiscalYearStartMonth);
      const state = await this.resolveState(supplier, document.number, fiscalYear);
      const created = await this.prisma.client.invoice.create({
        data: {
          number: document.number,
          issueDate,
          amount: document.totalAmount,
          state,
          imponibile: document.imponibile,
          iva: document.iva,
          aliquotaIva: document.aliquotaIva,
          ritenutaAmount: document.ritenutaAmount,
          ritenutaType: resolveRitenutaType(document, supplier),
          fiscalYear,
          buildingId: building.id,
          supplierId: supplier?.id ?? null,
          supplierPiva: rawSupplier.piva,
          supplierCf: rawSupplier.codiceFiscale,
          supplierName: rawSupplier.name,
          xmlDocumentId,
        },
        select: { id: true },
      });
      return { fileName, number: document.number, outcome: state, invoiceId: created.id };
    } catch (err) {
      return { fileName, number: document.number, outcome: 'error', error: errorCode(err) };
    }
  }

  private async matchSupplier(studioId: string, supplier: ParsedFatturaSupplier): Promise<MatchedSupplier | null> {
    const fiscalIds = [supplier.piva, supplier.codiceFiscale].filter((id): id is string => Boolean(id));
    if (fiscalIds.length === 0) {
      return null;
    }
    // codiceFiscale is encrypted at rest (non-deterministic), so matching happens on piva only.
    return this.prisma.client.supplier.findFirst({
      where: { studioId, isActive: true, piva: { in: fiscalIds } },
      select: { id: true, ritenutaType: true },
    });
  }

  private async resolveState(
    supplier: MatchedSupplier | null,
    number: string,
    fiscalYear: number,
  ): Promise<InvoiceState> {
    if (!supplier) {
      return 'suspended';
    }
    const duplicate = await this.prisma.client.invoice.findFirst({
      where: { supplierId: supplier.id, number, fiscalYear },
      select: { id: true },
    });
    return duplicate ? 'duplicate' : 'acquired';
  }

  async assignSupplier(id: string, studioId: string, dto: AssignInvoiceSupplierDto): Promise<void> {
    const invoice = await this.resolveInvoice(id, studioId);
    if (invoice.state !== 'suspended') {
      throw new ConflictException('INVOICE_NOT_SUSPENDED');
    }
    if (!dto.supplierId === !dto.supplierCreate) {
      throw new BadRequestException('SUPPLIER_REQUIRED');
    }
    if (dto.supplierCreate?.ritenutaType !== undefined) {
      if (!(RITENUTA_TYPES as readonly number[]).includes(dto.supplierCreate.ritenutaType)) {
        throw new BadRequestException('INVALID_RITENUTA_TYPE');
      }
    }
    if (dto.supplierId) {
      await this.assertSupplierInStudio(dto.supplierId, studioId);
    }
    await this.prisma.client.$transaction(async (tx) => {
      const supplierId = dto.supplierId ?? (await this.registerSupplier(tx, studioId, invoice, dto));
      const duplicate = await tx.invoice.findFirst({
        where: { supplierId, number: invoice.number, fiscalYear: invoice.fiscalYear, id: { not: invoice.id } },
        select: { id: true },
      });
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { supplierId, state: duplicate ? 'duplicate' : 'acquired' },
      });
    });
  }

  private async registerSupplier(
    tx: TxClient,
    studioId: string,
    invoice: { supplierPiva: string | null; supplierCf: string | null; buildingId: string },
    dto: AssignInvoiceSupplierDto,
  ): Promise<string> {
    const create = dto.supplierCreate;
    if (!create) {
      throw new BadRequestException('SUPPLIER_REQUIRED');
    }
    const created = await tx.supplier.create({
      data: {
        company: create.company.trim(),
        contact: '',
        email: '',
        phone: '',
        piva: invoice.supplierPiva ?? invoice.supplierCf ?? '',
        codiceFiscale: invoice.supplierCf,
        category: create.category ?? 'altro',
        ritenutaType: create.ritenutaType ?? 0,
        defaultExpenseAccountCode: create.defaultExpenseAccountCode,
        studioId,
        buildings: { connect: { id: invoice.buildingId } },
      },
      select: { id: true },
    });
    return created.id;
  }

  async confirmRitenuta(id: string, studioId: string, dto: ConfirmInvoiceRitenutaDto): Promise<void> {
    return confirmInvoiceRitenuta(this.prisma, id, studioId, dto);
  }

  async unlockDuplicate(id: string, studioId: string): Promise<void> {
    const invoice = await this.resolveInvoice(id, studioId);
    if (invoice.state !== 'duplicate') {
      throw new ConflictException('INVOICE_NOT_DUPLICATE');
    }
    await this.prisma.client.invoice.update({ where: { id }, data: { state: 'acquired' } });
  }

  private async resolveInvoice(
    id: string,
    studioId: string,
  ): Promise<{
    id: string;
    state: InvoiceState;
    number: string;
    fiscalYear: number | null;
    buildingId: string;
    supplierPiva: string | null;
    supplierCf: string | null;
  }> {
    const invoice = await this.prisma.client.invoice.findUnique({
      where: { id },
      include: { building: { select: { studioId: true } } },
    });
    if (!invoice || invoice.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return invoice;
  }

  private async resolveBuilding(buildingId: string, studioId: string): Promise<BuildingContext> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    return building;
  }

  private async assertSupplierInStudio(supplierId: string, studioId: string): Promise<void> {
    const supplier = await this.prisma.client.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier || supplier.studioId !== studioId) {
      throw new NotFoundException('SUPPLIER_NOT_FOUND');
    }
  }
}
