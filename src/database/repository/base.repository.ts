import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import {
  PaginationParams,
  PaginatedResult,
} from '../../common/interfaces/pagination.interface';

/**
 * Minimal common surface every Prisma delegate exposes — narrowed just
 * enough to type BaseRepository generically without importing every
 * model's concrete delegate type here.
 */
interface PrismaDelegate<TModel> {
  findFirst(args?: any): Promise<TModel | null>;
  findMany(args?: any): Promise<TModel[]>;
  findUnique(args: any): Promise<TModel | null>;
  create(args: any): Promise<TModel>;
  update(args: any): Promise<TModel>;
  delete(args: any): Promise<TModel>;
  count(args?: any): Promise<number>;
}

/**
 * Extend this for any module's repository that needs plain CRUD + pagination.
 * Override or add methods for anything domain-specific (includes,
 * transactional multi-step writes) rather than trying to make this base
 * class cover every case — it's deliberately thin.
 */
export abstract class BaseRepository<
  TModel,
  TDelegate extends PrismaDelegate<TModel>,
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

  /**
   * Named explicitly to avoid ambiguity with hardDelete — a caller must
   * consciously pick one. Requires the model to have a `deletedAt` column;
   * override findById/findMany in the concrete repository to filter
   * deletedAt: null if this model supports soft-delete.
   */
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
   * limit is clamped to [1, 100] — an unbounded client-supplied limit
   * would let a single request pull the entire table.
   */
  async paginate(
    params: PaginationParams,
    where: Record<string, unknown> = {},
    options: {
      orderBy?: Record<string, unknown>;
      include?: Record<string, unknown>;
    } = {},
  ): Promise<PaginatedResult<TModel>> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(Math.max(1, params.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const orderBy =
      options.orderBy ??
      (params.sortBy
        ? { [params.sortBy]: params.sortOrder ?? 'desc' }
        : { createdAt: 'desc' as const });

    const [data, total] = await Promise.all([
      this.delegate.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        ...(options.include ? { include: options.include } : {}),
      }),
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
    const clampedTake = Math.min(Math.max(1, take), 100);

    const items: TModel[] = await this.delegate.findMany({
      where,
      take: clampedTake + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'desc' },
    });

    const hasMore = items.length > clampedTake;
    const data = hasMore ? items.slice(0, clampedTake) : items;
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
