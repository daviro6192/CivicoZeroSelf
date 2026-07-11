import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { CREDIT_NOTE_TYPES, CreditNoteType } from '../../types/enums';

export class CreateCreditNoteDto {
  @FieldDefine({ description: 'credit note amount', type: 'float', min: 0.01, example: 150.0 })
  amount: number;

  @FieldDefine({
    description: 'description/reason',
    minLength: 5,
    maxLength: 500,
    example: 'Conguaglio spese riscaldamento 2025',
  })
  description: string;

  @FieldDefine({
    description: 'recipient unit id (optional, credit at building level if absent)',
    format: 'uuid',
    required: false,
  })
  unitId?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'credit note type', values: CREDIT_NOTE_TYPES })
  type: CreditNoteType;

  @FieldDefine({ description: 'linked rate id (requires unitId)', format: 'uuid', required: false })
  rateId?: string;
}

export class ListCreditNotesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by unit id', format: 'uuid', required: false })
  unitId?: string;

  @FieldDefine({ description: 'filter by type', values: CREDIT_NOTE_TYPES, required: false })
  type?: CreditNoteType;

  @FieldDefine({ description: 'include voided notes', type: 'boolean', required: false })
  includeVoided?: boolean;
}

export class CreditNoteResponseDto {
  @FieldDefine({ description: 'credit note id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'amount', type: 'float', example: 150.0 })
  amount: number;

  @FieldDefine({ description: 'description', example: 'Conguaglio spese riscaldamento 2025' })
  description: string;

  @FieldDefine({ description: 'unit id (absent if credit at building level)', format: 'uuid', required: false })
  unitId?: string;

  @FieldDefine({
    description: 'unit label (absent if credit at building level)',
    example: '12A',
    required: false,
  })
  unitNumber?: string;

  @FieldDefine({ description: 'credit note type', values: CREDIT_NOTE_TYPES })
  type: CreditNoteType;

  @FieldDefine({ description: 'linked rate id', format: 'uuid', required: false })
  rateId?: string;

  @FieldDefine({ description: 'linked transaction id', format: 'uuid', required: false })
  transactionId?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'voided date if cancelled', type: 'date', required: false })
  voidedAt?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}
