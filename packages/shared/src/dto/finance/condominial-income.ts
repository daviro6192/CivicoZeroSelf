import { FieldDefine } from '../../decorators';

export class CondominialIncomeQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;
}

export class IncomeLetterQueryDto extends CondominialIncomeQueryDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;
}

export class CondominialIncomeShareDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'unit number', example: 'A1' })
  unitNumber: string;

  @FieldDefine({ description: 'main condomino full name' })
  condominoName: string;

  @FieldDefine({ description: 'condomino fiscal code', required: false })
  condominoCf?: string;

  @FieldDefine({ description: 'whether the condomino has an email for the letter' })
  hasEmail: boolean;

  @FieldDefine({ description: 'unit millesimi', type: 'float', example: 85.5 })
  millesimi: number;

  @FieldDefine({ description: 'income share of the unit (millesimi)', type: 'float', example: 102.6 })
  quota: number;

  @FieldDefine({ description: 'whether the share exceeds the exemption threshold' })
  taxable: boolean;
}

export class CondominialIncomeResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;

  @FieldDefine({ description: 'ledger account code of the common-parts income', example: '4.20' })
  accountCode: string;

  @FieldDefine({ description: 'total common-parts income of the year from the ledger', type: 'float', example: 1200 })
  totalIncome: number;

  @FieldDefine({ description: 'per-condomino exemption threshold in euro', type: 'float', example: 25.82 })
  exemptionThreshold: number;

  @FieldDefine({ description: 'per-unit millesimal income shares', type: [CondominialIncomeShareDto] })
  shares: CondominialIncomeShareDto[];
}

export class SendIncomeLettersDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'tax year', type: 'number', example: 2026 })
  year: number;
}

export class SendIncomeLettersResponseDto {
  @FieldDefine({ description: 'letters sent', type: 'number', example: 10 })
  sent: number;

  @FieldDefine({ description: 'recipients skipped (no email or delivery suppressed)', type: 'number', example: 2 })
  skipped: number;
}
