import { User } from '../../../generated/prisma/client';

export interface UserWithRoles extends User {
  userRoles: Array<{
    role: {
      id: string;
      name: string;
      rolePermissions: Array<{
        permission: { name: string };
      }>;
    };
  }>;
}

export interface FlattenedUserAccess {
  roles: string[];
  permissions: string[];
}

export function flattenUserAccess(user: UserWithRoles): FlattenedUserAccess {
  const roles = user.userRoles.map((ur) => ur.role.name);
  const permissions = Array.from(
    new Set(
      user.userRoles.flatMap((ur) =>
        ur.role.rolePermissions.map((rp) => rp.permission.name),
      ),
    ),
  );

  return { roles, permissions };
}
