import { FieldDefine } from '../../decorators';
import type { HeatingType, SupplierCategory } from '../../types/enums';

export class BulkImportBuildingItemDto {
  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  name!: string;

  @FieldDefine({ description: 'full street address', example: 'Via Roma 15' })
  address!: string;

  @FieldDefine({ description: 'city', example: 'Milano' })
  city!: string;

  @FieldDefine({ description: 'postal code', example: '20100' })
  cap!: string;

  @FieldDefine({ description: 'province', required: false, example: 'MI' })
  province?: string;

  @FieldDefine({ description: 'country', required: false, example: 'IT' })
  country?: string;

  @FieldDefine({ description: 'building fiscal code', required: false })
  cf?: string;

  @FieldDefine({ description: 'iban', required: false })
  iban?: string;

  @FieldDefine({ description: 'number of floors', type: 'number', example: 5 })
  floors!: number;

  @FieldDefine({ description: 'total number of units', type: 'number', example: 20 })
  unitsCount!: number;

  @FieldDefine({ description: 'has elevator', type: 'boolean', example: true })
  elevator!: boolean;

  @FieldDefine({ description: 'heating type', example: 'centralizzato' })
  heating!: HeatingType;

  @FieldDefine({ description: 'year built', type: 'number', required: false, example: 1985 })
  yearBuilt?: number;
}

export class BulkImportSupplierItemDto {
  @FieldDefine({ description: 'company name', example: 'Idraulica Rossi Srl' })
  company!: string;

  @FieldDefine({ description: 'contact person name', example: 'Giuseppe Rossi' })
  contact!: string;

  @FieldDefine({ description: 'email', example: 'info@idraulica.it' })
  email!: string;

  @FieldDefine({ description: 'phone', example: '+39 02 1234567' })
  phone!: string;

  @FieldDefine({ description: 'partita iva', example: '12345678901' })
  piva!: string;

  @FieldDefine({ description: 'service category', example: 'idraulica' })
  category!: SupplierCategory;

  @FieldDefine({ description: 'iban', required: false })
  iban?: string;

  @FieldDefine({ description: 'address', required: false, example: 'Via Roma 1, Milano' })
  address?: string;
}

export class BulkImportBuildingsRequestDto {
  @FieldDefine({ description: 'buildings to create', type: [BulkImportBuildingItemDto] })
  items!: BulkImportBuildingItemDto[];
}

export class BulkImportSuppliersRequestDto {
  @FieldDefine({ description: 'suppliers to create', type: [BulkImportSupplierItemDto] })
  items!: BulkImportSupplierItemDto[];
}

export class BulkImportRowErrorDto {
  @FieldDefine({ description: 'zero-based row index in the original list', type: 'number', example: 3 })
  index!: number;

  @FieldDefine({ description: 'error code', example: 'INVALID_CAP' })
  code!: string;

  @FieldDefine({ description: 'human-readable error message', example: 'CAP non valido' })
  message!: string;
}

export class BulkImportResponseDto {
  @FieldDefine({ description: 'number of items successfully created', type: 'number', example: 5 })
  created!: number;

  @FieldDefine({ description: 'errors per row', type: [BulkImportRowErrorDto] })
  errors!: BulkImportRowErrorDto[];
}
