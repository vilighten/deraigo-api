import { PrismaClient } from '../../generated/prisma/client';
import {
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSION_MAP,
  buildPermissionCatalog,
} from './rbac.seed-data';

/**
 * Idempotently seeds the permission catalog, the four platform roles, and
 * the role-permission matrix. Safe to run on every application startup.
 */
export async function seedRbac(prisma: PrismaClient): Promise<void> {
  const catalog = buildPermissionCatalog();

  await Promise.all(
    catalog.map((permission) =>
      prisma.permission.upsert({
        where: { name: permission.name },
        update: {
          description: permission.description,
          module: permission.module,
        },
        create: permission,
      }),
    ),
  );

  const allPermissions = await prisma.permission.findMany();
  const permissionByName = new Map(allPermissions.map((p) => [p.name, p]));

  for (const roleName of Object.values(ROLES)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: ROLE_DESCRIPTIONS[roleName] },
      create: {
        name: roleName,
        description: ROLE_DESCRIPTIONS[roleName],
        isSystem: true,
      },
    });

    const permissionNames =
      roleName === ROLES.SUPER_ADMIN
        ? allPermissions.map((p) => p.name)
        : ROLE_PERMISSION_MAP[roleName];

    for (const permissionName of permissionNames) {
      const permission = permissionByName.get(permissionName);
      if (!permission) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }
}
