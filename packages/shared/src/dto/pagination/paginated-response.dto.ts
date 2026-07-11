import { FieldDefine } from '../../decorators';

export class PaginationMeta {
  @FieldDefine({ description: 'current page', type: 'number', example: 1 })
  page: number;

  @FieldDefine({ description: 'items per page', type: 'number', example: 20 })
  limit: number;

  @FieldDefine({ description: 'total items across all pages', type: 'number', example: 45 })
  total: number;

  @FieldDefine({ description: 'total pages', type: 'number', example: 3 })
  totalPages: number;

  @FieldDefine({ description: 'has next page', type: 'boolean', example: true })
  hasNext: boolean;

  @FieldDefine({ description: 'has previous page', type: 'boolean', example: false })
  hasPrev: boolean;
}

export class PaginatedResponseDto<T> {
  data: T[];

  @FieldDefine({ description: 'pagination metadata', type: PaginationMeta })
  meta: PaginationMeta;
}
