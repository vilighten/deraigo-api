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

@Injectable()
export class UsersRepository extends BaseRepository<User, Prisma.UserDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.user);
  }

  /**
   * Admin list view - paginated, filterable by role/status/search.
   * Uses BaseRepository.paginate() rather than reimplementing skip/take math.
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
              { email: { contains: filters.search, mode: 'insensitive' } },
              { username: { contains: filters.search, mode: 'insensitive' } },
              { firstName: { contains: filters.search, mode: 'insensitive' } },
              { lastName: { contains: filters.search, mode: 'insensitive' } },
              { phone: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.paginate(pagination, where, {
      userRoles: { include: { role: true } },
    });
  }

  async findDetailById(id: string): Promise<UserDetail | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userDetailInclude,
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

  /**
   * Creates the user, an empty profile, and assigns roles - all atomically.
   */
  async createWithProfileAndRoles(params: {
    email: string;
    username: string;
    phone?: string;
    firstName: string;
    lastName: string;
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
          firstName: params.firstName,
          lastName: params.lastName,
          password: params.passwordHash,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          createdById: params.createdById,
        },
      });

      await tx.profile.create({ data: { userId: user.id } });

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

  async updateStatus(id: string, status: UserStatus): Promise<User> {
    return this.update(id, { status });
  }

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

  // ---------- Roles ----------

  async findRoleByName(name: string) {
    return this.prisma.role.findFirst({ where: { name } });
  }

  async assignRole(userId: string, roleId: string) {
    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
  }

  async removeRole(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
  }

  async listRolesForUser(userId: string) {
    return this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
  }
}
