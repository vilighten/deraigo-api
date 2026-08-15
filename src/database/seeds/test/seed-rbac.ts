import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedRbac');

const ROLES = [
  { name: 'SUPER_ADMIN', description: 'Full system access', isSystem: true },
  {
    name: 'STORE_MANAGER',
    description: 'Manage products, orders, inventory',
    isSystem: true,
  },
  {
    name: 'SUPPORT_AGENT',
    description: 'Handle support tickets & returns',
    isSystem: true,
  },
  {
    name: 'FINANCE',
    description: 'Wallet, withdrawals, invoices',
    isSystem: true,
  },
  {
    name: 'CONTENT_EDITOR',
    description: 'Blogs, pages, banners',
    isSystem: true,
  },
] as const;

const MODULES = [
  'products',
  'orders',
  'users',
  'wallet',
  'coupons',
  'shipping',
  'cms',
  'support',
  'settings',
  'reports',
] as const;

const ACTIONS = ['create', 'read', 'update', 'delete', 'export'] as const;

/**
 * Roles + Permissions + RolePermission links.
 * Idempotent via unique name on Role/Permission.
 */
export async function seedRbac(prisma: PrismaClient) {
  const roleIds: Record<string, string> = {};

  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    roleIds[r.name] = role.id;
  }

  const permissionIds: string[] = [];
  for (const mod of MODULES) {
    for (const act of ACTIONS) {
      const name = `${mod}:${act}`;
      const perm = await prisma.permission.upsert({
        where: { name },
        update: {},
        create: {
          name,
          description: `${act} ${mod}`,
          module: mod,
        },
      });
      permissionIds.push(perm.id);

      // SUPER_ADMIN gets everything
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleIds.SUPER_ADMIN,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: roleIds.SUPER_ADMIN,
          permissionId: perm.id,
        },
      });
    }
  }

  // Manager: products / orders / shipping
  const managerMods = ['products', 'orders', 'shipping'];
  for (const mod of managerMods) {
    for (const act of ACTIONS) {
      const perm = await prisma.permission.findUnique({
        where: { name: `${mod}:${act}` },
      });
      if (!perm) continue;
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleIds.STORE_MANAGER,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: roleIds.STORE_MANAGER,
          permissionId: perm.id,
        },
      });
    }
  }

  // Support: support / orders
  for (const mod of ['support', 'orders']) {
    for (const act of ACTIONS) {
      const perm = await prisma.permission.findUnique({
        where: { name: `${mod}:${act}` },
      });
      if (!perm) continue;
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleIds.SUPPORT_AGENT,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: roleIds.SUPPORT_AGENT,
          permissionId: perm.id,
        },
      });
    }
  }

  logger.log(
    `RBAC seeded (${ROLES.length} roles, ${permissionIds.length} permissions).`,
  );
  return roleIds;
}
