import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, UserStatus } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { QueryCustomersDto } from './dto/query-customers.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Non-staff users only */
  private customerWhere(
    extra: Prisma.UserWhereInput = {},
  ): Prisma.UserWhereInput {
    return {
      userRoles: { none: {} },
      ...extra,
    };
  }

  private async paginate(
    where: Prisma.UserWhereInput,
    query: QueryCustomersDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    const searchWhere: Prisma.UserWhereInput = query.search
      ? {
          OR: [
            { email: { contains: query.search, mode: 'insensitive' } },
            { username: { contains: query.search, mode: 'insensitive' } },
            { phone: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const finalWhere: Prisma.UserWhereInput = {
      ...where,
      ...searchWhere,
      ...(query.status ? { status: query.status } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where: finalWhere,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          email: true,
          username: true,
          phone: true,
          status: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
          profile: {
            select: {
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
          userMemberships: {
            where: { status: { in: ['ACTIVE', 'PENDING'] } },
            take: 1,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              memberId: true,
              status: true,
              endDate: true,
              plan: { select: { name: true } },
            },
          },
          _count: {
            select: {
              orders: true,
              addresses: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where: finalWhere }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  findAll(query: QueryCustomersDto) {
    return this.paginate(this.customerWhere({ deletedAt: null }), query);
  }

  findBlocked(query: QueryCustomersDto) {
    return this.paginate(
      this.customerWhere({
        deletedAt: null,
        status: { in: [UserStatus.SUSPENDED, UserStatus.BANNED] },
      }),
      { ...query, status: undefined },
    );
  }

  findDeleted(query: QueryCustomersDto) {
    return this.paginate(
      this.customerWhere({
        OR: [{ deletedAt: { not: null } }, { status: UserStatus.DELETED }],
      }),
      { ...query, status: undefined },
    );
  }

  async stats() {
    const base = this.customerWhere({ deletedAt: null });
    const [total, active, suspended, banned, members] = await Promise.all([
      this.prisma.user.count({ where: base }),
      this.prisma.user.count({
        where: { ...base, status: UserStatus.ACTIVE },
      }),
      this.prisma.user.count({
        where: { ...base, status: UserStatus.SUSPENDED },
      }),
      this.prisma.user.count({
        where: { ...base, status: UserStatus.BANNED },
      }),
      this.prisma.user.count({
        where: {
          ...base,
          userMemberships: { some: { status: 'ACTIVE' } },
        },
      }),
    ]);
    return { total, active, suspended, banned, members };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: this.customerWhere({ id }),
      select: {
        id: true,
        email: true,
        username: true,
        phone: true,
        status: true,
        isEmailVerified: true,
        twoFactorEnabled: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        profile: true,
        userMemberships: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { plan: true },
        },
        _count: {
          select: { orders: true, addresses: true },
        },
      },
    });
    if (!user) throw new NotFoundException('Customer not found');
    return user;
  }

  async findAddresses(userId: string) {
    await this.assertCustomer(userId);
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findWishlist(userId: string) {
    await this.assertCustomer(userId);
    // Adjust model name if your schema uses WishlistItem / Bag differently
    return this.prisma.wishlist
      .findMany({
        where: { userId },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              // price fields per your schema
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
      .catch(() => []);
  }

  private async assertCustomer(id: string) {
    const user = await this.prisma.user.findFirst({
      where: this.customerWhere({ id }),
      select: { id: true },
    });
    if (!user) throw new NotFoundException('Customer not found');
  }
}
