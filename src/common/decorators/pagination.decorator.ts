import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { PaginationParams } from '../interfaces/pagination.interface';

/**
 * Extracts and normalizes pagination/filter/sort/search query params.
 * Usage: findAll(@Pagination() pagination: PaginationParams)
 * Supported query params: page, limit, sortBy, sortOrder, search
 */

export const Pagination = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): PaginationParams => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const query = request.query as Record<string, string | undefined>;

    return {
      page: query.page ? parseInt(query.page, 10) : 1,
      limit: query.limit ? Math.min(parseInt(query.limit, 10), 100) : 20,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder === 'asc' ? 'asc' : 'desc',
      search: query.search,
    };
  },
);
