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
  'users', // Module 1 — Identity & Access (staff + customer accounts)
  'roles', // Module 1 — Roles/Permissions themselves
  'catalog', // Module 5 — Products, Categories, Brands, Variants
  'inventory', // Module 5 — Warehouses, Stock Transfers, Suppliers, Purchase Orders
  'orders', // Module 7 — Orders, Returns, Refunds
  'shipping', // Module 15 — Carriers, Methods, Zones, Rates
  'marketing', // Module 8 — Coupons, Banners, Newsletter, Flash Sales, Affiliates, Campaigns
  'membership', // Module 9 — Plans, Subscriptions, Points
  'finance', // Module 10 — Wallet, Store Credit, Gift Cards, Withdrawals, Payments, Invoices, Tax
  'notifications', // Module 11 — Templates, Preferences, Push
  'media', // Module 12 — Media, File Uploads
  'content', // Module 13 — Blog, Pages, FAQs, Redirects
  'support', // Module 14 — Tickets, Knowledge Base
  'settings', // Module 16 — Feature Flags, Integrations, Store Settings, Channels, Webhooks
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
  // Broad operational access — the "day-to-day store manager" role.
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

  // Products, variants, warehouses, stock transfers, purchase orders,
  // suppliers — no access to orders, finance, marketing, or user management.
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

  // Front-line customer support — can look up orders and update their
  // status/notes, and work support tickets, but can't touch catalog,
  // finance, or marketing configuration.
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

  // Coupons, banners, flash sales, campaigns, affiliates, and the CMS —
  // no access to finance, inventory counts, or user accounts.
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

  // Reviews orders/refunds and wallet/gift-card/invoice activity; can't
  // edit catalog, marketing, or user roles.
  FINANCE_MANAGER: [
    'orders.read',
    'finance.create',
    'finance.read',
    'finance.update',
    'settings.read',
    'audit.read',
    'reports.read',
  ],

  // Blog, static pages, FAQs, and media — the narrowest role, no access to
  // commerce data at all.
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
