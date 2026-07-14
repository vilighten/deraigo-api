import { Injectable } from '@nestjs/common';
import { Prisma, User } from '../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import { UserWithRoles } from '../interfaces/user-with-roles.interface';

const USER_WITH_ROLES_INCLUDE = {
  userRoles: {
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    },
  },
} satisfies Prisma.UserInclude;

@Injectable()
export class UserRepository extends BaseRepository<User, Prisma.UserDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { email: email.toLowerCase() },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { username: username.toLowerCase() },
    });
  }

  async findByEmailOrUsername(identifier: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { username: identifier.toLowerCase() },
        ],
      },
    });
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { username: username.toLowerCase() },
    });
    return count > 0;
  }

  async isEmailTaken(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email: email.toLowerCase() },
    });
    return count > 0;
  }

  async findByIdWithRoles(id: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: USER_WITH_ROLES_INCLUDE,
    }) as Promise<UserWithRoles | null>;
  }

  async findByEmailWithRoles(email: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
      include: USER_WITH_ROLES_INCLUDE,
    }) as Promise<UserWithRoles | null>;
  }

  async assignDefaultRole(userId: string, roleName: string): Promise<void> {
    const role = await this.prisma.role.findFirst({
      where: { name: roleName },
    });
    if (!role) {
      throw new Error(
        `Role "${roleName}" does not exist. Run the seeder first.`,
      );
    }

    await this.prisma.userRole.create({
      data: { userId, roleId: role.id },
    });
  }
}
