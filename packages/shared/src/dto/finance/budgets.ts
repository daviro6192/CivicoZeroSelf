import { FieldDefine } from '../../decorators';

export class GetBudgetQueryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year of the budget', type: 'number', example: 2027 })
  fiscalYear: number;
}

export class CreateBudgetFromConsuntivoDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year of the new budget', type: 'number', example: 2027 })
  fiscalYear: number;

  @FieldDefine({ description: 'fiscal year of the consuntivo to copy from', type: 'number', example: 2026 })
  sourceFiscalYear: number;

  @FieldDefine({
    description: 'flat variation percentage applied to every copied amount',
    type: 'float',
    min: -100,
    max: 1000,
    required: false,
    example: 5,
  })
  variationPct?: number;
}

export class BudgetLineInputDto {
  @FieldDefine({ description: 'expense account id (leaf of the building chart)', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'budgeted amount', type: 'float', min: 0, example: 1200.0 })
  amount: number;
}

export class UpdateBudgetDto {
  @FieldDefine({ description: 'free notes on the budget', maxLength: 2000, required: false })
  notes?: string;

  @FieldDefine({ description: 'budget lines, replacing the existing ones', type: [BudgetLineInputDto] })
  lines: BudgetLineInputDto[];
}

export class BudgetLineResponseDto {
  @FieldDefine({ description: 'line id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'account id', format: 'uuid' })
  accountId: string;

  @FieldDefine({ description: 'account code', example: '5.10' })
  code: string;

  @FieldDefine({ description: 'account name', example: 'Pulizie' })
  name: string;

  @FieldDefine({ description: 'budgeted amount', type: 'float', example: 1200.0 })
  amount: number;
}

export class BudgetResponseDto {
  @FieldDefine({ description: 'budget id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'fiscal year', type: 'number', example: 2027 })
  fiscalYear: number;

  @FieldDefine({ description: 'free notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'total budgeted amount', type: 'float', example: 18500.0 })
  total: number;

  @FieldDefine({ description: 'budget lines ordered by account code', type: [BudgetLineResponseDto] })
  lines: BudgetLineResponseDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}
