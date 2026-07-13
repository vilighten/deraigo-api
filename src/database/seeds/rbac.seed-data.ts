export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  INSIDER: 'INSIDER',
  MEMBER: 'MEMBER',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  SUPER_ADMIN: 'Full, unrestricted access to every module in the system',
  ADMIN: 'Administrative access via the Admin Panel',
  INSIDER: 'Read-mostly access via the Insider Portal',
  MEMBER: 'Default role for customers registering via the Ecommerce Website',
};

export const PERMISSION_MODULES = [
  'users',
  'roles',
  'products',
  'categories',
  'orders',
  'coupons',
  'memberships',
  'wallet',
  'notifications',
  'media',
  'audit',
] as const;

export const PERMISSION_ACTIONS = [
  'create',
  'read',
  'update',
  'delete',
] as const;

export function buildPermissionCatalog(): Array<{
  name: string;
  module: string;
  description: string;
}> {
  const catalog: Array<{ name: string; module: string; description: string }> =
    [];

  for (const module of PERMISSION_MODULES) {
    for (const action of PERMISSION_ACTIONS) {
      catalog.push({
        name: `${module}.${action}`,
        module,
        description: `Permission to ${action} ${module}`,
      });
    }
  }

  return catalog;
}

export const ROLE_PERMISSION_MAP: Record<
  Exclude<RoleName, 'SUPER_ADMIN'>,
  string[]
> = {
  ADMIN: [
    'users.create',
    'users.read',
    'users.update',
    'users.delete',
    'roles.read',
    'products.create',
    'products.read',
    'products.update',
    'products.delete',
    'categories.create',
    'categories.read',
    'categories.update',
    'categories.delete',
    'orders.read',
    'orders.update',
    'coupons.create',
    'coupons.read',
    'coupons.update',
    'coupons.delete',
    'memberships.create',
    'memberships.read',
    'memberships.update',
    'wallet.read',
    'wallet.update',
    'notifications.create',
    'notifications.read',
    'media.create',
    'media.read',
    'media.delete',
    'audit.read',
  ],
  INSIDER: [
    'users.read',
    'products.read',
    'orders.read',
    'coupons.read',
    'memberships.read',
    'wallet.read',
    'notifications.read',
    'media.read',
    'audit.read',
  ],
  MEMBER: [
    'products.read',
    'categories.read',
    'orders.read',
    'notifications.read',
    'media.create',
    'media.read',
  ],
};
