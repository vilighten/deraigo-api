import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { Prisma, UserStatus } from '../../generated/prisma/client';

@Injectable()
export class CustomersRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Customers are User rows with zero UserRole assignments — this is the
  // whole distinction from staff, matching the identity model established
  // for this project: a customer is never given an RBAC role.
  private baseWhere(deleted?: boolean): Prisma.UserWhereInput {
    return {
      userRoles: { none: {} },
      deletedAt: deleted ? { not: null } : null,
    };
  }

  async findAll(filters: {
    status?: UserStatus;
    groupId?: string;
    deleted?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...this.baseWhere(filters.deleted),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.groupId
        ? { customerGroups: { some: { id: filters.groupId } } }
        : {}),
      ...(filters.search
        ? {
            OR: [
              { email: { contains: filters.search, mode: 'insensitive' } },
              { username: { contains: filters.search, mode: 'insensitive' } },
              { phone: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          username: true,
          phone: true,
          status: true,
          isEmailVerified: true,
          createdAt: true,
          deletedAt: true,
          profile: {
            select: { firstName: true, lastName: true, avatarUrl: true },
          },
          customerGroups: {
            select: { id: true, name: true },
          },
          _count: {
            select: { orders: true, addresses: true, wishlist: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    return this.prisma.user.findFirst({
      where: { id, userRoles: { none: {} } },
      include: {
        profile: true,
        addresses: { where: { deletedAt: null } },
        userMemberships: {
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        customerGroups: true,
        _count: { select: { orders: true, wishlist: true } },
      },
    });
  }

  async findAddresses(userId: string) {
    return this.prisma.address.findMany({
      where: { userId, deletedAt: null },
      orderBy: { isDefault: 'desc' },
    });
  }

  async findWishlist(userId: string) {
    return this.prisma.wishlist.findMany({
      where: { userId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            thumbnail: true,
            price: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async setStatus(id: string, status: UserStatus) {
    return this.prisma.user.update({ where: { id }, data: { status } });
  }

  async softDelete(id: string, deletedBy: string) {
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy },
    });
  }

  async restore(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: null, deletedBy: null },
    });
  }

  // Kicks an already-logged-in customer out immediately on suspend/ban/
  // delete, instead of waiting for their access token to naturally expire
  // (JwtStrategy's live status check already blocks the NEXT request, this
  // also stops them from silently renewing via refresh in the meantime).
  async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revoked: false },
      data: {
        revoked: true,
        revokedAt: new Date(),
        revokedReason: 'Account moderated',
      },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true, revokedAt: new Date() },
    });
  }
}
