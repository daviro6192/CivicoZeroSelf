import { BadRequestException, Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { BulkImportSupplierItemDto, BulkImportResponseDto, BulkImportRowErrorDto } from '@civicozero/shared';

const SUPPLIER_CATEGORIES_VALUES = [
  'idraulica',
  'elettricista',
  'pulizie',
  'ascensori',
  'giardinaggio',
  'edilizia',
  'altro',
] as const;

const TEMPLATE_HEADERS = ['company', 'contact', 'email', 'phone', 'piva', 'category', 'iban', 'address'];

const TEMPLATE_EXAMPLE = [
  'Idraulica Rossi Srl',
  'Giuseppe Rossi',
  'info@idraulica.it',
  '+39 02 1234567',
  '12345678901',
  'idraulica',
  '',
  'Via Roma 1, Milano',
];

@Injectable()
export class BulkImportSuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  generateTemplate(): Buffer {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, TEMPLATE_EXAMPLE]);
    XLSX.utils.book_append_sheet(wb, ws, 'Fornitori');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }

  async bulkCreate(studioId: string, items: BulkImportSupplierItemDto[]): Promise<BulkImportResponseDto> {
    if (items.length === 0) {
      throw new BadRequestException({ code: 'EMPTY_ITEMS', message: 'Nessun fornitore da importare' });
    }
    if (items.length > 200) {
      throw new BadRequestException({ code: 'TOO_MANY_ITEMS', message: 'Massimo 200 fornitori per import' });
    }
    const { valid, errors } = this.validateItems(items);
    if (valid.length === 0) {
      return { created: 0, errors };
    }
    const data = valid.map(({ item }) => this.toPrismaCreate(item, studioId));
    const result = await this.prisma.client.supplier.createMany({ data, skipDuplicates: true });
    return { created: result.count, errors };
  }

  private validateItems(items: BulkImportSupplierItemDto[]): {
    valid: { index: number; item: BulkImportSupplierItemDto }[];
    errors: BulkImportRowErrorDto[];
  } {
    const valid: { index: number; item: BulkImportSupplierItemDto }[] = [];
    const errors: BulkImportRowErrorDto[] = [];
    items.forEach((item, idx) => {
      const err = validateSupplier(item, idx);
      if (err) {
        errors.push(err);
      } else {
        valid.push({ index: idx, item });
      }
    });
    return { valid, errors };
  }

  private toPrismaCreate(item: BulkImportSupplierItemDto, studioId: string): Prisma.SupplierCreateManyInput {
    return {
      company: item.company.trim(),
      contact: item.contact.trim(),
      email: item.email.trim().toLowerCase(),
      phone: item.phone.trim(),
      piva: item.piva.trim(),
      category: item.category,
      iban: item.iban?.trim() || null,
      address: item.address?.trim() || null,
      studioId,
    };
  }
}

type SupplierRuleResult = { code: string; message: string } | null;
type SupplierRule = (item: BulkImportSupplierItemDto) => SupplierRuleResult;

const checkCompany: SupplierRule = (i): SupplierRuleResult =>
  !i.company || i.company.trim().length < 2
    ? { code: 'INVALID_COMPANY', message: 'Ragione sociale obbligatoria (min 2 caratteri)' }
    : null;

const checkContact: SupplierRule = (i): SupplierRuleResult =>
  !i.contact || i.contact.trim().length < 2 ? { code: 'INVALID_CONTACT', message: 'Referente obbligatorio' } : null;

const checkEmail: SupplierRule = (i): SupplierRuleResult =>
  !i.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.email.trim())
    ? { code: 'INVALID_EMAIL', message: 'Email non valida' }
    : null;

const checkPhone: SupplierRule = (i): SupplierRuleResult =>
  !i.phone || i.phone.trim().length < 5 ? { code: 'INVALID_PHONE', message: 'Telefono obbligatorio' } : null;

const checkPiva: SupplierRule = (i): SupplierRuleResult =>
  !i.piva || !/^\d{11}$/.test(i.piva.trim())
    ? { code: 'INVALID_PIVA', message: 'Partita IVA non valida (11 cifre)' }
    : null;

const checkCategory: SupplierRule = (i): SupplierRuleResult =>
  !(SUPPLIER_CATEGORIES_VALUES as readonly string[]).includes(i.category)
    ? { code: 'INVALID_CATEGORY', message: `Categoria non valida (${SUPPLIER_CATEGORIES_VALUES.join(', ')})` }
    : null;

const SUPPLIER_RULES: SupplierRule[] = [checkCompany, checkContact, checkEmail, checkPhone, checkPiva, checkCategory];

function validateSupplier(item: BulkImportSupplierItemDto, index: number): BulkImportRowErrorDto | null {
  for (const rule of SUPPLIER_RULES) {
    const err = rule(item);
    if (err) {return { index, ...err };}
  }
  return null;
}
