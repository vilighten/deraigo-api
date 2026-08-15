import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ProductStatus } from '../../generated/prisma/client';

export interface ProductSearchParams {
  query: string;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  take?: number;
  skip?: number;
}

/**
 * Postgres `ILIKE` + trigram is enough at launch (see architecture doc §9
 * search row). Plan the Elasticsearch/Meilisearch migration trigger by
 * catalog size or query complexity now — don't wait until search is
 * visibly slow to start that conversation.
 *
 * For production, add a `pg_trgm` GIN index on Product.name/tags via a
 * raw-SQL migration (Prisma doesn't model trigram indexes natively):
 *   CREATE EXTENSION IF NOT EXISTS pg_trgm;
 *   CREATE INDEX products_name_trgm_idx ON products USING GIN (name gin_trgm_ops);
 */
@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async searchAdmin(query: string, take = 5) {
    if (!query?.trim()) {
      return { products: [], orders: [], users: [] };
    }

    const [products, orders, users] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          deletedAt: null,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { sku: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, sku: true, price: true },
        take,
      }),

      // Order has no `customer` relation or `status` field — it's a
      // denormalized snapshot (supports guest checkout) plus separate
      // paymentStatus/shippingStatus enums.
      this.prisma.order.findMany({
        where: {
          OR: [
            { orderNumber: { contains: query, mode: 'insensitive' } },
            { customerEmail: { contains: query, mode: 'insensitive' } },
            { customerFirstName: { contains: query, mode: 'insensitive' } },
            { customerLastName: { contains: query, mode: 'insensitive' } },
            { customerPhone: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          orderNumber: true,
          paymentStatus: true,
          shippingStatus: true,
          total: true,
        },
        take,
      }),

      // User has no firstName/lastName directly — those live on the
      // Profile relation.
      this.prisma.user.findMany({
        where: {
          deletedAt: null,
          OR: [
            { email: { contains: query, mode: 'insensitive' } },
            { username: { contains: query, mode: 'insensitive' } },
            {
              profile: {
                is: { firstName: { contains: query, mode: 'insensitive' } },
              },
            },
            {
              profile: {
                is: { lastName: { contains: query, mode: 'insensitive' } },
              },
            },
          ],
        },
        select: {
          id: true,
          email: true,
          username: true,
          profile: { select: { firstName: true, lastName: true } },
        },
        take,
      }),
    ]);

    return { products, orders, users };
  }

  async searchProducts(params: ProductSearchParams) {
    return this.prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        deletedAt: null,
        OR: [
          { name: { contains: params.query, mode: 'insensitive' } },
          { tags: { has: params.query } },
          { description: { contains: params.query, mode: 'insensitive' } },
        ],
        ...(params.categoryId ? { categoryId: params.categoryId } : {}),
        ...(params.brandId ? { brandId: params.brandId } : {}),
        ...(params.minPrice || params.maxPrice
          ? {
              price: {
                ...(params.minPrice ? { gte: params.minPrice } : {}),
                ...(params.maxPrice ? { lte: params.maxPrice } : {}),
              },
            }
          : {}),
      },
      take: params.take ?? 20,
      skip: params.skip ?? 0,
      orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
    });
  }

  async searchBlogs(query: string, take = 10) {
    return this.prisma.blog.findMany({
      where: {
        isPublished: true,
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } },
        ],
      },
      take,
      orderBy: { publishedAt: 'desc' },
    });
  }
}
