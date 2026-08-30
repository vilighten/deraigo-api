import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { Prisma, User, UserStatus } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  userWithRolesInclude,
  UserWithRoles,
} from '../interfaces/user-roles.interface';
import { UserListType } from '../dto/query-users.dto';

/**
 * Data-access layer for the User model.
 * Handles only account-level data + roles.
 * Profile / Address are never touched here.
 */
@Injectable()
export class UsersRepository extends BaseRepository<User, Prisma.UserDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.user);
  }

  // ─── Reads ───────────────────────────────────────────────────────

  async findAllForAdmin(
    filters: {
      search?: string;
      role?: string;
      status?: UserStatus;
      type?: UserListType;
    },
    pagination: PaginationParams,
  ) {
    const type = filters.type ?? UserListType.ALL;

    const typeWhere: Prisma.UserWhereInput =
      type === UserListType.CUSTOMER
        ? { userRoles: { none: {} } }
        : type === UserListType.MEMBER
          ? {
              userMemberships: {
                some: { status: { in: ['ACTIVE', 'PENDING'] } },
              },
            }
          : type === UserListType.STAFF
            ? { userRoles: { some: {} } }
            : {};

    const where: Prisma.UserWhereInput = {
      ...(filters.status === UserStatus.DELETED ? {} : { deletedAt: null }),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.role
        ? { userRoles: { some: { role: { name: filters.role } } } }
        : {}),
      ...typeWhere,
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

    return this.paginate(pagination, where, {
      include: {
        userRoles: { include: { role: true } },
        profile: {
          select: { firstName: true, lastName: true, avatarUrl: true },
        },
        userMemberships: {
          where: { status: { in: ['ACTIVE', 'PENDING'] } },
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            memberId: true,
            status: true,
            startDate: true,
            endDate: true,
            rewardPoints: true,
            plan: { select: { id: true, name: true, price: true } },
          },
        },
      },
    });
  }

  async findDetailById(
    id: string,
    includeDeleted = false,
  ): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      include: {
        userRoles: { include: { role: true } },
        profile: {
          select: { firstName: true, lastName: true, avatarUrl: true },
        },
        userMemberships: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { plan: { select: { id: true, name: true, price: true } } },
        },
      },
    });
  }

  /** Includes soft-deleted users (needed for permanent delete flow). */
  async findByIdIncludingDeleted(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: { userRoles: { include: { role: true } } },
    });
  }

  async findWithRolesById(id: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userWithRolesInclude,
    });
  }

  async findByEmail(
    email: string,
    includeDeleted = false,
  ): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        email: email.toLowerCase(),
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
    });
  }

  async findByUsername(
    username: string,
    includeDeleted = false,
  ): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        username: username.toLowerCase(),
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
    });
  }

  async existsById(id: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!row;
  }

  // ─── Create (staff / admin-created accounts) ─────────────────────

  /**
   * Creates User + optional role assignments.
   * Empty roleNames = customer account (no staff access).
   * Never assign a fake "MEMBER" / "CUSTOMER" role — membership is separate.
   */
  async createWithRoles(params: {
    email: string;
    username: string;
    phone?: string;
    passwordHash: string;
    roleNames: string[];
    createdById?: string;
  }): Promise<User> {
    return this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: params.email.toLowerCase(),
          username: params.username.toLowerCase(),
          phone: params.phone,
          password: params.passwordHash,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          createdById: params.createdById,
        },
      });

      if (params.roleNames.length) {
        const roles = await tx.role.findMany({
          where: { name: { in: params.roleNames } },
        });

        if (roles.length) {
          await tx.userRole.createMany({
            data: roles.map((role) => ({
              userId: user.id,
              roleId: role.id,
            })),
          });
        }
      }

      return user;
    });
  }

  // ─── Updates ─────────────────────────────────────────────────────

  async updateStatus(id: string, status: UserStatus): Promise<User> {
    return this.update(id, { status });
  }

  async updatePassword(id: string, passwordHash: string): Promise<User> {
    return this.update(id, {
      password: passwordHash,
      tokenVersion: { increment: 1 },
    });
  }

  async setTwoFactor(id: string, enabled: boolean): Promise<User> {
    return this.update(id, { twoFactorEnabled: enabled });
  }

  // ─── Soft / Permanent Delete / Restore ───────────────────────────

  async softDeleteUser(id: string, deletedById?: string): Promise<User> {
    return this.update(id, {
      deletedAt: new Date(),
      status: UserStatus.DELETED,
      deletedBy: deletedById,
    });
  }

  async restore(id: string): Promise<User> {
    return this.update(id, {
      deletedAt: null,
      deletedBy: null,
      status: UserStatus.ACTIVE,
    });
  }

  async permanentDelete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  // ─── Roles ───────────────────────────────────────────────────────

  async findRoleByName(name: string) {
    return this.prisma.role.findFirst({ where: { name } });
  }

  async findRolesForUser(userId: string) {
    return this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
  }

  async assignRole(userId: string, roleId: string) {
    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
  }

  async removeRole(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRole.deleteMany({
      where: { userId, roleId },
    });
  }

  /**
   * Atomically replaces the user's entire role set.
   */
  async replaceRoles(userId: string, roleIds: string[]): Promise<void> {
    await this.prisma.executeInTransaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId } });
      if (roleIds.length) {
        await tx.userRole.createMany({
          data: roleIds.map((roleId) => ({ userId, roleId })),
        });
      }
    });
  }
}
