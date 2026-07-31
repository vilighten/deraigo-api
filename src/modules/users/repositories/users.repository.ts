import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import { Prisma, User, UserStatus } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  userWithRolesInclude,
  UserWithRoles,
} from '../interfaces/user-roles.interface';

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
    filters: { search?: string; role?: string; status?: UserStatus },
    pagination: PaginationParams,
  ) {
    const where: Prisma.UserWhereInput = {
      ...(filters.status === 'DELETED' ? {} : { deletedAt: null }),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.role
        ? { userRoles: { some: { role: { name: filters.role } } } }
        : {}),
      ...(filters.search
        ? {
            OR: [
              { username: { contains: filters.search, mode: 'insensitive' } },
              { email: { contains: filters.search, mode: 'insensitive' } },
              { phone: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.paginate(pagination, where, {
      userRoles: { include: { role: true } },
      // Read-only display join - Profile stays out of every write path
      // (create/update DTOs), this is purely so the admin table can show
      // a name/avatar instead of a bare email.
      profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
    });
  }

  async findDetailById(
    id: string,
    includeDeleted = false,
  ): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      include: { userRoles: { include: { role: true } } },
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

  async existsById(id: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!row;
  }

  // ─── Create ──────────────────────────────────────────────────────

  /**
   * Creates User + role assignments only.
   * Profile is created later via Profile module.
   */
  async createWithRoles(params: {
    username: string;
    email: string;
    phone?: string;
    passwordHash: string;
    roleNames: string[];
    createdById?: string;
  }): Promise<User> {
    return this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: params.username.toLowerCase(),
          email: params.email.toLowerCase(),
          phone: params.phone,
          password: params.passwordHash,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          createdById: params.createdById,
        },
      });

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
