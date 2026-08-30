import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../../database/repository/base.repository';
import { Prisma, Role } from '../../../../generated/prisma/client';

@Injectable()
export class RolesRepository extends BaseRepository<Role, Prisma.RoleDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.role);
  }

  async findAllWithCounts() {
    return this.prisma.role.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
      },
    });
  }

  async findByIdWithPermissions(id: string) {
    return this.prisma.role.findFirst({
      where: { id, deletedAt: null },
      include: {
        rolePermissions: { include: { permission: true } },
      },
    });
  }

  async findByName(name: string): Promise<Role | null> {
    return this.prisma.role.findFirst({ where: { name, deletedAt: null } });
  }

  async createWithPermissions(params: {
    name: string;
    description?: string;
    permissionNames: string[];
  }) {
    return this.prisma.executeInTransaction(async (tx) => {
      const role = await tx.role.create({
        data: { name: params.name, description: params.description },
      });

      if (params.permissionNames.length) {
        const permissions = await tx.permission.findMany({
          where: { name: { in: params.permissionNames } },
        });

        await tx.rolePermission.createMany({
          data: permissions.map((p) => ({
            roleId: role.id,
            permissionId: p.id,
          })),
          skipDuplicates: true,
        });
      }

      return role;
    });
  }

  /**
   * Replaces the role's entire permission set with the given list
   * (removes anything not in the list, adds anything missing).
   */
  async replacePermissions(roleId: string, permissionNames: string[]) {
    return this.prisma.executeInTransaction(async (tx) => {
      const permissions = await tx.permission.findMany({
        where: { name: { in: permissionNames } },
      });

      await tx.rolePermission.deleteMany({ where: { roleId } });

      if (permissions.length) {
        await tx.rolePermission.createMany({
          data: permissions.map((p) => ({ roleId, permissionId: p.id })),
        });
      }

      return tx.role.findFirst({
        where: { id: roleId },
        include: { rolePermissions: { include: { permission: true } } },
      });
    });
  }

  async softDelete(id: string): Promise<Role> {
    return this.update(id, { deletedAt: new Date() });
  }

  async countUsersWithRole(roleId: string): Promise<number> {
    return this.prisma.userRole.count({ where: { roleId } });
  }

  // ---------- Permissions catalog ----------

  async findAllPermissions() {
    return this.prisma.permission.findMany({ orderBy: { module: 'asc' } });
  }
}
