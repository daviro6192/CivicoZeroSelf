import { FieldDefine } from '../../decorators';
import { BalanceSheetLineProposalDto } from './transactions';

export class BulkCreateTransactionItemDto {
  @FieldDefine({ description: 'transaction date', type: 'date' })
  date: string;

  @FieldDefine({ description: 'transaction description', minLength: 2, maxLength: 500 })
  description: string;

  @FieldDefine({ description: 'amount (positive)', type: 'float', min: 0.01 })
  amount: number;

  @FieldDefine({ description: 'entrata or uscita', values: ['entrata', 'uscita'] })
  type: 'entrata' | 'uscita';

  @FieldDefine({ description: 'expense/income category', required: false })
  category?: string;
}

export class BulkCreateTransactionsDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'transaction items', type: [BulkCreateTransactionItemDto] })
  items: BulkCreateTransactionItemDto[];
}

export class BulkCreateTransactionErrorDto {
  @FieldDefine({ description: 'row index (0-based)', type: 'number' })
  rowIndex: number;

  @FieldDefine({ description: 'error message' })
  message: string;
}

export class BulkCreateTransactionsResponseDto {
  @FieldDefine({ description: 'total rows processed', type: 'number' })
  totalProcessed: number;

  @FieldDefine({ description: 'total transactions created', type: 'number' })
  totalCreated: number;

  @FieldDefine({ description: 'total duplicates skipped', type: 'number' })
  totalSkipped: number;

  @FieldDefine({ description: 'validation errors', type: [BulkCreateTransactionErrorDto] })
  errors: BulkCreateTransactionErrorDto[];

  @FieldDefine({
    description: 'aggregated proposals to add the imported amounts to the consuntivo of the matching year',
    type: [BalanceSheetLineProposalDto],
    required: false,
  })
  balanceProposals?: BalanceSheetLineProposalDto[];
}
