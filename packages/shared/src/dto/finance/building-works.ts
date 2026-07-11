import { FieldDefine } from '../../decorators';

export class CreateBuildingWorkDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'work description', minLength: 2, maxLength: 300, example: 'Rifacimento facciata' })
  description: string;

  @FieldDefine({ description: 'deduction rate percent (36 or 50)', type: 'number', example: 50 })
  aliquota: number;

  @FieldDefine({ description: 'fiscal year of the deduction', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'amount paid with bonifico parlante in the year', type: 'float', min: 0, example: 10000 })
  amountPaid: number;
}

export class UpdateBuildingWorkDto {
  @FieldDefine({ description: 'work description', minLength: 2, maxLength: 300, required: false })
  description?: string;

  @FieldDefine({ description: 'deduction rate percent (36 or 50)', type: 'number', required: false })
  aliquota?: number;

  @FieldDefine({ description: 'amount paid with bonifico parlante', type: 'float', min: 0, required: false })
  amountPaid?: number;
}

export class ListBuildingWorksQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'filter by fiscal year', type: 'number', required: false, example: 2026 })
  fiscalYear?: number;
}

export class BuildingWorkResponseDto {
  @FieldDefine({ description: 'work id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'work description' })
  description: string;

  @FieldDefine({ description: 'deduction rate percent', type: 'number', example: 50 })
  aliquota: number;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'amount paid with bonifico parlante', type: 'float', example: 10000 })
  amountPaid: number;

  @FieldDefine({ description: 'total unit payments registered', type: 'float', example: 9500 })
  paymentsTotal: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class AddWorkPaymentDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'amount paid by the unit', type: 'float', min: 0.01, example: 500 })
  amount: number;

  @FieldDefine({ description: 'payment date', type: 'date', example: '2026-11-30' })
  paidDate: string;
}

export class WorkDeductionRowDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'unit number', example: 'A1' })
  unitNumber: string;

  @FieldDefine({ description: 'main condomino full name' })
  condominoName: string;

  @FieldDefine({ description: 'condomino fiscal code', required: false })
  condominoCf?: string;

  @FieldDefine({ description: 'unit millesimi', type: 'float', example: 85.5 })
  millesimi: number;

  @FieldDefine({ description: 'theoretical share of the paid works (millesimi)', type: 'float', example: 855 })
  quotaTeorica: number;

  @FieldDefine({ description: 'amount actually paid by the unit within 31/12', type: 'float', example: 855 })
  versato: number;

  @FieldDefine({ description: 'whether the condomino is delinquent (deduction zeroed)' })
  moroso: boolean;

  @FieldDefine({ description: 'deductible amount (min of quota and versato, zero if delinquent)', type: 'float' })
  detraibile: number;

  @FieldDefine({ description: 'deduction at the work rate', type: 'float', example: 427.5 })
  detrazione: number;
}

export class WorkDeductionsResponseDto {
  @FieldDefine({ description: 'work id', format: 'uuid' })
  workId: string;

  @FieldDefine({ description: 'work description' })
  description: string;

  @FieldDefine({ description: 'deduction rate percent', type: 'number', example: 50 })
  aliquota: number;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2026 })
  fiscalYear: number;

  @FieldDefine({ description: 'amount paid with bonifico parlante', type: 'float', example: 10000 })
  amountPaid: number;

  @FieldDefine({ description: 'per-unit deduction rows', type: [WorkDeductionRowDto] })
  rows: WorkDeductionRowDto[];

  @FieldDefine({ description: 'total deductions', type: 'float', example: 4750 })
  totalDetrazioni: number;
}
