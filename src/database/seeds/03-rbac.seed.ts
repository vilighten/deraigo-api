import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../generated/prisma/client';
import {
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSION_MAP,
  buildPermissionCatalog,
} from './02-rbac.seed-data';

const logger = new Logger('seedRbac');

// =============================================================================
// seedRbac — creates the permission catalog + default STAFF roles.
//
// Ownership boundary (answers "can permissions be created from the frontend?"):
//   • Permission CATALOG (the list of `module.action` strings in
//     rbac.seed-data.ts) stays code-owned. Each one corresponds to a
//     @RequirePermission('orders.update')-style guard on an actual NestJS
//     endpoint — a permission row with no matching guard is meaningless, so
//     it must be added in code (here) alongside the endpoint that checks it.
//   • Which ROLE has which permission is NOT meant to stay hardcoded past
//     this first seed. Build an Access Control > Roles screen in the Admin
//     Panel backed by:
//       GET  /roles                       list roles
//       POST /roles                       create a new role (e.g. "Support Agent")
//       GET  /permissions                 list the full catalog (for checkboxes)
//       PUT  /roles/:id/permissions       replace a role's RolePermission rows
//     That screen writes directly to Role/RolePermission — no redeploy needed
//     to change who can do what, or to add a brand-new role. This function
//     only sets sane DEFAULTS the first time the app boots against an empty
//     database; it never runs again in a way that would undo an admin's
//     later changes (see skipDuplicates below — it only adds, never removes).
// =============================================================================
export async function seedRbac(prisma: PrismaClient): Promise<void> {
  const catalog = buildPermissionCatalog();

  // ---------- Fast exit: already fully seeded? ----------
  const existingPermissionCount = await prisma.permission.count();
  const existingRoleCount = await prisma.role.count();

  if (
    existingPermissionCount === catalog.length &&
    existingRoleCount === Object.keys(ROLES).length
  ) {
    // Already seeded on a previous run - skip entirely, no need to touch
    // the database further (this is what was taking 5-10 minutes).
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

    // skipDuplicates: only ADDS missing default rows, never deletes an
    // existing RolePermission row — so an admin who unchecked a permission
    // in the UI stays unchecked even if this seed runs again later (e.g.
    // after a deploy that added new permission keys to the catalog).
    await prisma.rolePermission.createMany({
      data: rolePermissionData,
      skipDuplicates: true,
    });
  }

  logger.log(
    `Seeded ${catalog.length} permissions across ${Object.keys(ROLES).length} roles.`,
  );
}
