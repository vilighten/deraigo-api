import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../generated/prisma/client';
import {
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSION_MAP,
  buildPermissionCatalog,
} from './data/rbac';

const logger = new Logger('seedRbac');

export async function seedRbac(prisma: PrismaClient): Promise<void> {
  const catalog = buildPermissionCatalog();

  // ---------- Fast exit: already fully seeded? ----------
  const existingPermissionCount = await prisma.permission.count();
  const existingRoleCount = await prisma.role.count();

  if (
    existingPermissionCount === catalog.length &&
    existingRoleCount === Object.keys(ROLES).length
  ) {
    logger.log('Permissions and roles already seeded - skipping.');
    return;
  }

  // ---------- Batch-create permissions (single round trip, skips duplicates) ----------
  await prisma.permission.createMany({
    data: catalog,
    skipDuplicates: true,
  });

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

    const rolePermissionData = permissionNames
      .map((name) => permissionByName.get(name))
      .filter((p): p is NonNullable<typeof p> => !!p)
      .map((permission) => ({ roleId: role.id, permissionId: permission.id }));

    await prisma.rolePermission.createMany({
      data: rolePermissionData,
      skipDuplicates: true,
    });
  }

  logger.log(
    `Seeded ${catalog.length} permissions across ${Object.keys(ROLES).length} roles.`,
  );
}
