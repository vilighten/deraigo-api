import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import { Prisma, User, UserStatus } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  userDetailInclude,
  userWithRolesInclude,
  UserDetail,
  UserWithRoles,
} from '../interfaces/user-with-relations.interface';

/**
 * Data-access layer for the User model.
 *
 * Responsibilities:
 *  - Admin list / detail queries
 *  - User + Profile dual-table writes (transactional)
 *  - Soft-delete / restore
 *  - Role assignment
 *  - Bulk status & soft-delete operations
 *
 * Business logic stays in UsersService; this class only talks to Prisma.
 */
@Injectable()
export class UsersRepository extends BaseRepository<User, Prisma.UserDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.user);
  }

  // ─── Queries ─────────────────────────────────────────────────────

  /**
   * Admin list view — paginated and filterable by role / status / search.
   * Soft-deleted users are always excluded.
   * Delegates skip/take math to BaseRepository.paginate().
   */
  async findAllForAdmin(
    filters: { search?: string; role?: string; status?: UserStatus },
    pagination: PaginationParams,
  ) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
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
              {
                profile: {
                  firstName: { contains: filters.search, mode: 'insensitive' },
                },
              },
              {
                profile: {
                  lastName: { contains: filters.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    return this.paginate(pagination, where, {
      profile: true,
      userRoles: { include: { role: true } },
    });
  }

  /**
   * Full user detail (profile + roles + relations).
   * Returns null if the user is soft-deleted or does not exist.
   */
  async findDetailById(id: string): Promise<UserDetail | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userDetailInclude,
    });
  }

  /**
   * Lightweight lookup that only includes roles.
   * Used when we need role checks without loading the full profile graph.
   */
  async findWithRolesById(id: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userWithRolesInclude,
    });
  }

  /**
   * Lookup by username (always lower-cased).
   * Set includeDeleted=true when checking uniqueness on restore/create.
   */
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

  /**
   * Lookup by email (always lower-cased).
   * Set includeDeleted=true when checking uniqueness on restore/create.
   */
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

  // ─── Create ──────────────────────────────────────────────────────

  /**
   * Atomically creates User + Profile + Role assignments in one transaction.
   * Admin-created users are marked ACTIVE and email-verified by default.
   */
  async createWithProfileAndRoles(params: {
    username: string;
    email: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    roleNames: string[];
    passwordHash: string;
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

          profile: {
            create: {
              firstName: params.firstName ?? '',
              lastName: params.lastName ?? '',
              avatarUrl: params.avatarUrl,
            },
          },
        },
        include: { profile: true },
      });

      const roles = await tx.role.findMany({
        where: { name: { in: params.roleNames } },
      });

      if (roles.length) {
        await tx.userRole.createMany({
          data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
        });
      }

      return user;
    });
  }

  // ─── Update ──────────────────────────────────────────────────────

  /**
   * Updates User fields and optionally upserts firstName / lastName
   * on the related Profile row — all inside a single transaction.
   */
  async updateWithProfile(
    id: string,
    userFields: Prisma.UserUpdateInput,
    profileFields: { firstName?: string; lastName?: string },
  ): Promise<User> {
    return this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.update({ where: { id }, data: userFields });

      if (
        profileFields.firstName !== undefined ||
        profileFields.lastName !== undefined
      ) {
        await tx.profile.upsert({
          where: { userId: id },
          update: profileFields,
          create: {
            userId: id,
            firstName: profileFields.firstName ?? '',
            lastName: profileFields.lastName ?? '',
          },
        });
      }

      return user;
    });
  }

  /**
   * Upserts avatarUrl on the Profile row.
   * Creates a minimal Profile if one does not yet exist.
   */
  async updateAvatar(id: string, avatarUrl: string): Promise<void> {
    await this.prisma.profile.upsert({
      where: { userId: id },
      update: { avatarUrl },
      create: { userId: id, firstName: '', lastName: '', avatarUrl },
    });
  }

  /**
   * Changes only the status field (ACTIVE, SUSPENDED, BANNED, …).
   */
  async updateStatus(id: string, status: UserStatus): Promise<User> {
    return this.update(id, { status });
  }

  // ─── Soft-delete / Permanant-delete / Restore ───────────────────────────────────────

  /**
   * Soft-deletes a user: sets deletedAt + status=DELETED.
   * Order history and wallet records remain intact.
   */
  async softDeleteUser(id: string, deletedById?: string): Promise<User> {
    return this.update(id, {
      deletedAt: new Date(),
      status: UserStatus.DELETED,
      deletedBy: deletedById,
    });
  }

  async existsById(id: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!row;
  }

  /**
   * Permamant-deletes a user: sets deletedAt + status=DELETED.
   */
  async permanentDelete(id: string): Promise<void> {
    // Prisma cascade / onDelete on relations should clean children
    await this.prisma.user.delete({ where: { id } });
  }

  /**
   * Restores a soft-deleted user back to ACTIVE.
   */
  async restore(id: string): Promise<User> {
    return this.update(id, {
      deletedAt: null,
      deletedBy: null,
      status: UserStatus.ACTIVE,
    });
  }

  // ─── Roles ───────────────────────────────────────────────────────

  /**
   * Looks up a Role by its unique name.
   */
  async findRoleByName(name: string) {
    return this.prisma.role.findFirst({ where: { name } });
  }

  /**
   * Assigns a role to a user (idempotent — upsert).
   */
  async assignRole(userId: string, roleId: string) {
    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
  }

  /**
   * Removes a specific role from a user.
   */
  async removeRole(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
  }

  /**
   * Returns all roles currently assigned to a user.
   */
  async listRolesForUser(userId: string) {
    return this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
  }

  // ─── Bulk operations ─────────────────────────────────────────────

  /**
   * Bulk status change. Soft-deleted users are excluded.
   */
  async bulkUpdateStatus(ids: string[], status: UserStatus) {
    return this.prisma.user.updateMany({
      where: { id: { in: ids }, deletedAt: null },
      data: { status },
    });
  }

  /**
   * Bulk soft-delete. Sets deletedAt + status=DELETED for every given id.
   */
  async bulkSoftDelete(ids: string[], deletedById?: string) {
    return this.prisma.user.updateMany({
      where: { id: { in: ids } },
      data: {
        deletedAt: new Date(),
        status: UserStatus.DELETED,
        deletedBy: deletedById,
      },
    });
  }

  /**
   * Bulk restore. Clears deletedAt and sets status back to ACTIVE.
   */
  async bulkRestore(ids: string[]) {
    return this.prisma.user.updateMany({
      where: { id: { in: ids } },
      data: {
        deletedAt: null,
        deletedBy: null,
        status: UserStatus.ACTIVE,
      },
    });
  }
}
