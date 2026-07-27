import { Prisma } from '../../../generated/prisma/client';

/**
 * Shape returned when a user is fetched with its roles/permissions
 * attached.
 *
 * IMPORTANT: this must use `satisfies`, not a `: Prisma.UserInclude`
 * annotation. An explicit annotation widens the object to the generic
 * interface shape and GetPayload loses the nested relation types
 * (role/rolePermissions/permission become invisible to TS).
 */
export const userWithRolesInclude = {
  profile: true,
  userRoles: {
    include: {
      role: {
        include: { rolePermissions: { include: { permission: true } } },
      },
    },
  },
} satisfies Prisma.UserInclude;

export type UserWithRoles = Prisma.UserGetPayload<{
  include: typeof userWithRolesInclude;
}>;

/**
 * Full admin detail view - roles + profile + addresses.
 */
export const userDetailInclude = {
  profile: true,
  addresses: true,
  userRoles: { include: { role: true } },
} satisfies Prisma.UserInclude;

export type UserDetail = Prisma.UserGetPayload<{
  include: typeof userDetailInclude;
}>;

export function flattenRoles(user: UserWithRoles) {
  const roles = user.userRoles.map((ur) => ur.role.name);
  const permissionsSet = new Set<string>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permissionsSet.add(rp.permission.name);
    }
  }
  return { roles, permissions: Array.from(permissionsSet) };
}

/**
 * Flattens Profile's firstName/lastName/avatarUrl onto the top level of
 * the returned object, so API responses stay backwards-compatible with
 * the frontend (which was built expecting these fields directly on User).
 */
export function flattenProfileFields<
  T extends {
    profile?: {
      firstName?: string;
      lastName?: string;
      avatarUrl?: string | null;
    } | null;
  },
>(
  user: T,
): T & { firstName: string; lastName: string; avatarUrl: string | null } {
  return {
    ...user,
    firstName: user.profile?.firstName ?? '',
    lastName: user.profile?.lastName ?? '',
    avatarUrl: user.profile?.avatarUrl ?? null,
  };
}
