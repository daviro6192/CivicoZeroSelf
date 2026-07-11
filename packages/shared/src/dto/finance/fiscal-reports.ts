import { FieldDefine } from '../../decorators';

// --- Certificazione Unica (CU) ---

export class GenerateCuDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year of the certifications', type: 'number', example: 2026 })
  year: number;
}

export class CuQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;
}

export class CuCertificationDto {
  @FieldDefine({ description: 'certification id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  supplierId: string;

  @FieldDefine({ description: 'supplier name' })
  supplierName: string;

  @FieldDefine({ description: 'supplier vat number', required: false })
  supplierPiva?: string;

  @FieldDefine({ description: 'supplier fiscal code', required: false })
  supplierCf?: string;

  @FieldDefine({ description: 'supplier email', required: false })
  supplierEmail?: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'gross compensation paid (imponibile)', type: 'float', example: 1500.0 })
  grossAmount: number;

  @FieldDefine({ description: 'withholdings applied', type: 'float', example: 300.0 })
  withholdingAmount: number;

  @FieldDefine({ description: 'when the certification was emailed', type: 'date', required: false })
  sentAt?: string;

  @FieldDefine({ description: 'email address the certification was sent to', required: false })
  sentTo?: string;
}

export class SendCuDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'restrict the send to these supplier ids', type: ['string'], required: false })
  supplierIds?: string[];
}

export class SendCuResponseDto {
  @FieldDefine({ description: 'certifications emailed', type: 'number', example: 3 })
  sent: number;

  @FieldDefine({ description: 'certifications skipped (missing email or already sent)', type: 'number', example: 1 })
  skipped: number;
}

// --- Modello 770 ---

export class Modello770QueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year of the withholdings', type: 'number', example: 2026 })
  year: number;
}

export class Modello770RigaStDto {
  @FieldDefine({ description: 'codice tributo', example: '1040' })
  codiceTributo: string;

  @FieldDefine({ description: 'reference month (1-12)', type: 'number', example: 6 })
  referenceMonth: number;

  @FieldDefine({ description: 'reference year', type: 'number', example: 2026 })
  referenceYear: number;

  @FieldDefine({ description: 'amount paid with the f24', type: 'float', example: 200.0 })
  amount: number;

  @FieldDefine({ description: 'f24 due date', type: 'date' })
  dueDate: string;

  @FieldDefine({ description: 'payment date (quietanza)', type: 'date', required: false })
  paidAt?: string;

  @FieldDefine({ description: 'f24 state', example: 'paid' })
  state: string;
}

// --- Quadro AC ---

export class QuadroAcQueryDto {
  @FieldDefine({ description: 'calendar year of the paid invoices', type: 'number', example: 2026 })
  year: number;
}

export class QuadroAcRowDto {
  @FieldDefine({ description: 'supplier id', format: 'uuid' })
  supplierId: string;

  @FieldDefine({ description: 'supplier name' })
  supplierName: string;

  @FieldDefine({ description: 'supplier vat number', required: false })
  supplierPiva?: string;

  @FieldDefine({ description: 'supplier fiscal code', required: false })
  supplierCf?: string;

  @FieldDefine({ description: 'total paid in the year', type: 'float', example: 1200.0 })
  total: number;
}

export class QuadroAcBuildingDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name' })
  buildingName: string;

  @FieldDefine({ description: 'suppliers above the threshold', type: [QuadroAcRowDto] })
  rows: QuadroAcRowDto[];
}

export class QuadroAcResponseDto {
  @FieldDefine({ description: 'calendar year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'threshold applied in euro (258.23)', type: 'float', example: 258.23 })
  threshold: number;

  @FieldDefine({ description: 'buildings of the studio with reportable suppliers', type: [QuadroAcBuildingDto] })
  buildings: QuadroAcBuildingDto[];
}

export class Modello770ResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'quadro ST rows from the generated f24 models', type: [Modello770RigaStDto] })
  righeSt: Modello770RigaStDto[];

  @FieldDefine({ description: 'withholdings applied in the year', type: 'float', example: 300.0 })
  totalOperate: number;

  @FieldDefine({ description: 'withholdings paid via f24', type: 'float', example: 300.0 })
  totalVersate: number;

  @FieldDefine({ description: 'operate minus versate', type: 'float', example: 0 })
  saldo: number;

  @FieldDefine({ description: 'whether operate and versate match (saldo zero)' })
  quadrato: boolean;
}
