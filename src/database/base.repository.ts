import { PrismaService } from './prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';

import {
  PaginationParams,
  PaginatedResult,
} from '../common/interfaces/pagination.interface';

/**
 * Generic base repository providing common CRUD + pagination behavior.
 * Concrete repositories (e.g. UserRepository) extend this and supply
 * their Prisma delegate plus model-specific query helpers.
 *
 * TModel   - the shape returned by Prisma for this model
 * TDelegate - the Prisma delegate type, e.g. Prisma.UserDelegate
 */
export abstract class BaseRepository<
  TModel,
  TDelegate extends {
    findUnique: (...args: any[]) => any;
    findFirst: (...args: any[]) => any;
    findMany: (...args: any[]) => any;
    create: (...args: any[]) => any;
    update: (...args: any[]) => any;
    delete: (...args: any[]) => any;
    count: (...args: any[]) => any;
  },
> {
  protected constructor(
    protected readonly prisma: PrismaService,
    protected readonly delegate: TDelegate,
  ) {}

  async findById(
    id: string,
    args?: Record<string, unknown>,
  ): Promise<TModel | null> {
    return this.delegate.findUnique({ where: { id }, ...args });
  }

  async findOne(where: Record<string, unknown>): Promise<TModel | null> {
    return this.delegate.findFirst({ where });
  }

  async findMany(args?: Record<string, unknown>): Promise<TModel[]> {
    return this.delegate.findMany(args ?? {});
  }

  async create(data: Record<string, unknown>): Promise<TModel> {
    return this.delegate.create({ data });
  }

  async update(id: string, data: Record<string, unknown>): Promise<TModel> {
    return this.delegate.update({ where: { id }, data });
  }

  async softDelete(id: string): Promise<TModel> {
    return this.delegate.update({
      where: { id },
      data: { deletedAt: new Date() },
    } as any);
  }

  async hardDelete(id: string): Promise<TModel> {
    return this.delegate.delete({ where: { id } });
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    return this.delegate.count({ where });
  }

  /**
   * Offset-based pagination with filtering, sorting and search support.
   * Concrete repositories pass in a pre-built `where` clause for their
   * model-specific search/filter logic.
   */
  async paginate(
    params: PaginationParams,
    where: Record<string, unknown> = {},
    include?: Record<string, unknown>,
  ): Promise<PaginatedResult<TModel>> {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? params.limit : 20;
    const skip = (page - 1) * limit;

    const orderBy = params.sortBy
      ? { [params.sortBy]: params.sortOrder ?? 'desc' }
      : { createdAt: 'desc' as const };

    const [data, total] = await Promise.all([
      this.delegate.findMany({ where, skip, take: limit, orderBy, include }),
      this.delegate.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Cursor-based pagination — preferred for large, frequently-scrolled lists
   * (e.g. notifications, activity feeds) since it stays stable under inserts.
   */
  async paginateByCursor(
    where: Record<string, unknown>,
    cursor: string | undefined,
    take = 20,
  ): Promise<{ data: TModel[]; nextCursor: string | null }> {
    const items: TModel[] = await this.delegate.findMany({
      where,
      take: take + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'desc' },
    });

    const hasMore = items.length > take;
    const data = hasMore ? items.slice(0, take) : items;
    const nextCursor = hasMore
      ? (data[data.length - 1] as unknown as { id: string }).id
      : null;

    return { data, nextCursor };
  }

  async runInTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.executeInTransaction(fn);
  }
}
