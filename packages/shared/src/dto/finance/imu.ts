import { FieldDefine } from '../../decorators';

export const IMU_RATE = ['acconto', 'saldo'] as const;
export type ImuRataDto = (typeof IMU_RATE)[number];

export class CreateCommonPropertyDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'property description', minLength: 2, maxLength: 300, example: 'Alloggio portineria' })
  description: string;

  @FieldDefine({ description: 'cadastral category', minLength: 1, maxLength: 10, example: 'A/10' })
  categoria: string;

  @FieldDefine({ description: 'cadastral income (rendita catastale)', type: 'float', min: 0.01, example: 1200 })
  rendita: number;

  @FieldDefine({ description: 'condominium ownership percentage', type: 'float', min: 0.01, example: 100 })
  possessoPct: number;

  @FieldDefine({ description: 'municipal imu rate per mille', type: 'float', min: 0, example: 10.6 })
  aliquota: number;
}

export class UpdateCommonPropertyDto {
  @FieldDefine({ description: 'property description', minLength: 2, maxLength: 300, required: false })
  description?: string;

  @FieldDefine({ description: 'cadastral category', minLength: 1, maxLength: 10, required: false })
  categoria?: string;

  @FieldDefine({ description: 'cadastral income (rendita catastale)', type: 'float', min: 0.01, required: false })
  rendita?: number;

  @FieldDefine({ description: 'condominium ownership percentage', type: 'float', min: 0.01, required: false })
  possessoPct?: number;

  @FieldDefine({ description: 'municipal imu rate per mille', type: 'float', min: 0, required: false })
  aliquota?: number;
}

export class ListCommonPropertiesQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;
}

export class CommonPropertyResponseDto {
  @FieldDefine({ description: 'property id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'property description' })
  description: string;

  @FieldDefine({ description: 'cadastral category', example: 'A/10' })
  categoria: string;

  @FieldDefine({ description: 'cadastral income (rendita catastale)', type: 'float', example: 1200 })
  rendita: number;

  @FieldDefine({ description: 'condominium ownership percentage', type: 'float', example: 100 })
  possessoPct: number;

  @FieldDefine({ description: 'municipal imu rate per mille', type: 'float', example: 10.6 })
  aliquota: number;

  @FieldDefine({ description: 'cadastral multiplier applied to the category', type: 'number', example: 80 })
  moltiplicatore: number;

  @FieldDefine({ description: 'taxable base (rendita revalued 5% times multiplier)', type: 'float', example: 100800 })
  base: number;

  @FieldDefine({ description: 'yearly imu due for the condominium share', type: 'float', example: 1068.48 })
  annua: number;

  @FieldDefine({ description: 'acconto due on june 16 (50%)', type: 'float', example: 534.24 })
  acconto: number;

  @FieldDefine({ description: 'saldo due on december 16', type: 'float', example: 534.24 })
  saldo: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class ImuSummaryQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;
}

export class ImuUnitShareDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'unit number', example: 'A1' })
  unitNumber: string;

  @FieldDefine({ description: 'main condomino full name' })
  condominoName: string;

  @FieldDefine({ description: 'unit millesimi', type: 'float', example: 85.5 })
  millesimi: number;

  @FieldDefine({ description: 'yearly imu share of the unit (millesimi)', type: 'float', example: 91.35 })
  quotaAnnua: number;

  @FieldDefine({ description: 'acconto share of the unit', type: 'float', example: 45.68 })
  quotaAcconto: number;

  @FieldDefine({ description: 'saldo share of the unit', type: 'float', example: 45.67 })
  quotaSaldo: number;
}

export class ImuSummaryResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'total taxable base', type: 'float', example: 100800 })
  totalBase: number;

  @FieldDefine({ description: 'total yearly imu', type: 'float', example: 1068.48 })
  totalAnnua: number;

  @FieldDefine({ description: 'total acconto due on june 16', type: 'float', example: 534.24 })
  totalAcconto: number;

  @FieldDefine({ description: 'total saldo due on december 16', type: 'float', example: 534.24 })
  totalSaldo: number;

  @FieldDefine({ description: 'acconto due date', type: 'date', example: '2026-06-16' })
  accontoDueDate: string;

  @FieldDefine({ description: 'saldo due date', type: 'date', example: '2026-12-16' })
  saldoDueDate: string;

  @FieldDefine({ description: 'taxable common properties with computed amounts', type: [CommonPropertyResponseDto] })
  properties: CommonPropertyResponseDto[];

  @FieldDefine({ description: 'per-unit millesimal split of the yearly imu', type: [ImuUnitShareDto] })
  unitShares: ImuUnitShareDto[];
}

export class GenerateImuF24Dto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'installment to pay', values: IMU_RATE })
  rata: ImuRataDto;
}
