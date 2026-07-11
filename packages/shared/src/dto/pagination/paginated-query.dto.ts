import { FieldDefine } from '../../decorators';
import { SORT_ORDERS, SortOrder } from '../../types/enums';

export class PaginatedQueryDto {
  @FieldDefine({
    description: 'page number (1-based)',
    type: 'number',
    min: 1,
    required: false,
    example: 1,
  })
  page?: number = 1;

  @FieldDefine({
    description: 'items per page',
    type: 'number',
    min: 1,
    max: 1000,
    required: false,
    example: 20,
  })
  limit?: number = 20;

  @FieldDefine({
    description: 'sort field',
    required: false,
    example: 'createdAt',
  })
  sortBy?: string = 'createdAt';

  @FieldDefine({
    description: 'sort direction',
    values: SORT_ORDERS,
    required: false,
  })
  sortOrder?: SortOrder = 'desc';

  @FieldDefine({
    description: 'text search across searchable fields',
    required: false,
    example: 'mario rossi',
  })
  search?: string;
}
