export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  SUPER_ADMIN: 'Full, unrestricted access to every module in the system',
  ADMIN: 'Administrative access via the Admin Panel',
};

export const PERMISSION_MODULES = [
  'users', // Module 1 — Identity & Access (staff + customer accounts)
  'roles', // Module 1 — Roles/Permissions themselves
  'catalog', // Module 5 — Products, Categories, Brands, Variants
  'inventory', // Module 5 — Warehouses, Stock Transfers, Suppliers
  'orders', // Module 7 — Orders, Returns, Refunds
  'shipping', // Module 15 — Carriers, Methods, Zones, Rates
  'marketing', // Module 8 — Coupons, Banners, Newsletter
  'membership', // Module 9 — Plans, Subscriptions, Points
  'finance', // Module 10 — Wallet, Gift Cards, Withdrawals, Payments, Invoices
  'notifications', // Module 11 — Templates, Preferences, Push
  'media', // Module 12 — Media, File Uploads
  'content', // Module 13 — Blog, Pages, FAQs, Redirects
  'support', // Module 14 — Tickets, Knowledge Base
  'settings', // Module 16 — Feature Flags, Integrations, Store Settings
  'audit', // Module 3 — Audit Logs, Activity Logs
  'reports', // Cross-module — read-only reporting (only 'read' is meaningful)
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
      // 'reports' is read-only by nature — skip create/update/delete so we
      // don't seed permission rows that no guard will ever check for.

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
};
