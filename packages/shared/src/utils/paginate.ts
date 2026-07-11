import { PaginatedQueryDto } from '../dto/pagination';
import { PaginationMeta } from '../dto/pagination/paginated-response.dto';

interface PrismaQueryOptions {
  skip: number;
  take: number;
  orderBy: Record<string, string>;
}

export function paginateQuery(query: PaginatedQueryDto): PrismaQueryOptions {
  return {
    skip: ((query.page ?? 1) - 1) * (query.limit ?? 20),
    take: query.limit ?? 20,
    orderBy: { [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc' },
  };
}

export function buildPaginationMeta(total: number, query: PaginatedQueryDto): PaginationMeta {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const totalPages = Math.ceil(total / limit);
  const meta = new PaginationMeta();
  meta.page = page;
  meta.limit = limit;
  meta.total = total;
  meta.totalPages = totalPages;
  meta.hasNext = page < totalPages;
  meta.hasPrev = page > 1;
  return meta;
}
