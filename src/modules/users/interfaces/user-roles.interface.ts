import { Prisma } from '../../../generated/prisma/client';

/**
 * Include shape for role/permission lookups only.
 * Must use `satisfies` so nested relation types stay intact.
 */
export const userWithRolesInclude = {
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

export type UserWithRoles = Prisma.UserGetPayload<{
  include: typeof userWithRolesInclude;
}>;

/**
 * Flattens roles + permissions into simple arrays.
 */
export function flattenRoles(user: UserWithRoles) {
  const roles = user.userRoles.map((ur) => ur.role.name);

  const permissionsSet = new Set<string>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permissionsSet.add(rp.permission.name);
    }
  }

  return {
    roles,
    permissions: Array.from(permissionsSet),
  };
}
