export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  INVENTORY_MANAGER: 'INVENTORY_MANAGER',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
  MARKETING_MANAGER: 'MARKETING_MANAGER',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  CONTENT_EDITOR: 'CONTENT_EDITOR',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  SUPER_ADMIN: 'Full, unrestricted access to every module in the system',
  ADMIN: 'Administrative access via the Admin Panel',
  INVENTORY_MANAGER:
    'Manages products, variants, warehouses, stock transfers, purchase orders, and suppliers',
  SUPPORT_AGENT:
    'Handles customer support tickets, order lookups, and order status updates',
  MARKETING_MANAGER:
    'Manages coupons, banners, flash sales, campaigns, and CMS content',
  FINANCE_MANAGER:
    'Reviews orders, refunds, wallet/gift-card activity, invoices, and payout requests',
  CONTENT_EDITOR: 'Manages blog posts, static pages, FAQs, and media uploads',
};

export const PERMISSION_MODULES = [
  'users',
  'roles',
  'catalog',
  'inventory',
  'orders',
  'shipping',
  'marketing',
  'membership',
  'finance',
  'notifications',
  'media',
  'content',
  'support',
  'settings',
  'audit',
  'reports',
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
      if (module === 'reports' && action !== 'read') continue;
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
    'catalog.create',
    'catalog.read',
    'catalog.update',
    'catalog.delete',
    'inventory.create',
    'inventory.read',
    'inventory.update',
    'orders.read',
    'orders.update',
    'shipping.create',
    'shipping.read',
    'shipping.update',
    'marketing.create',
    'marketing.read',
    'marketing.update',
    'marketing.delete',
    'membership.create',
    'membership.read',
    'membership.update',
    'finance.read',
    'finance.update',
    'notifications.create',
    'notifications.read',
    'media.create',
    'media.read',
    'media.delete',
    'content.create',
    'content.read',
    'content.update',
    'content.delete',
    'support.read',
    'support.update',
    'settings.read',
    'settings.update',
    'audit.read',
    'reports.read',
  ],
  INVENTORY_MANAGER: [
    'catalog.create',
    'catalog.read',
    'catalog.update',
    'inventory.create',
    'inventory.read',
    'inventory.update',
    'inventory.delete',
    'shipping.read',
    'reports.read',
  ],
  SUPPORT_AGENT: [
    'users.read',
    'orders.read',
    'orders.update',
    'support.create',
    'support.read',
    'support.update',
    'notifications.read',
    'reports.read',
  ],
  MARKETING_MANAGER: [
    'marketing.create',
    'marketing.read',
    'marketing.update',
    'marketing.delete',
    'membership.read',
    'content.create',
    'content.read',
    'content.update',
    'media.create',
    'media.read',
    'reports.read',
  ],
  FINANCE_MANAGER: [
    'orders.read',
    'finance.create',
    'finance.read',
    'finance.update',
    'settings.read',
    'audit.read',
    'reports.read',
  ],
  CONTENT_EDITOR: [
    'content.create',
    'content.read',
    'content.update',
    'content.delete',
    'media.create',
    'media.read',
    'media.delete',
  ],
};
