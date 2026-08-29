// =============================================================================
// Deraigo — full seed sequence (01 → 19)
// =============================================================================
// One numbered sequence covering EVERY model in schema.prisma, in the order
// it must run:
//
//   01-04  CORE / BOOT seeds  — also wired into seeder.service.ts so they run
//          automatically on every app startup (onApplicationBootstrap):
//            01  Setting + Channels
//            02  RBAC catalog data (roles/permissions definitions, no DB writes)
//            03  Permission catalog + default Role/RolePermission rows
//            04  Super Admin user (env-driven: SUPER_ADMIN_EMAIL/USERNAME/PASSWORD)
//
//   05-19  DEV / DUMMY seeds — realistic Pakistan-focused demo data. Run
//          manually against a dev/staging DB only (see "Usage" below) —
//          never wire these into onApplicationBootstrap:
//            05  Locations (Pakistan provinces & cities)
//            06  Taxonomy (Brand, Color, Size, Category tree, Collections, Tags)
//            07  Inventory (Warehouses, Suppliers)
//            08  Products (Products, Variants, Images, WarehouseStock, StockMovement)
//            09  Shipping & Tax (Carriers, Methods, Zones, Rates, TaxRate)
//            10  Membership & Marketing (Plans, PointRules, CustomerGroups,
//                Coupons, FlashSale, Banners, Newsletter)
//            11  CMS & Support (Pages, FAQs, Announcement, Blog, KB articles,
//                NotificationTemplates)
//            12  Demo users & orders (customers, profiles, addresses, wallets,
//                wishlists, reviews, orders, invoices, a support ticket)
//            13  Auth & security (2nd ADMIN staff user, 2FA, sessions,
//                refresh tokens, login history, devices, audit/activity logs,
//                OTP & email verification)
//            14  Purchasing (StockTransfer, PurchaseOrder + items)
//            15  Cart & returns (Bag, AbandonedBag, ReturnRequest, OrderRefund,
//                CouponUsage)
//            16  Loyalty & affiliate (UserMembership, PointsTransaction,
//                Affiliate, AffiliatePayout, Campaign)
//            17  Finance extra (StoreCredit, WithdrawalRequest, GiftCard,
//                PaymentTransaction)
//            18  Notifications & media (Notification, PushToken, Media,
//                FileUpload)
//            19  Platform & webhooks (Redirect, IntegrationSetting,
//                FeatureFlag, ConsentLog, DataDeletionRequest, ApiKey,
//                WebhookSubscription/Log/Event)
//
// USAGE
//   1. Copy this whole folder into your deraigo-api repo, e.g. as
//      `src/seeds/` (replacing your current `src/seeds/` if you're adopting
//      this numbering) or `prisma/seeds/` — just keep every file's relative
//      import `../../generated/prisma/client` pointing at
//      `src/generated/prisma/client` from wherever it ends up.
//   2. `seeder.service.ts` only imports 01/03/04 and runs on every boot —
//      that part of your app is unchanged in behavior, just renumbered.
//   3. For the full dummy dataset (05-19), add to package.json:
//        "seed:dev": "ts-node src/seeds/index.ts"
//      then run `npm run seed:dev` against a dev/staging database. It will
//      also re-run 01/03/04 (harmless — they're idempotent) before laying
//      down the demo data.
// =============================================================================

// This is a standalone script (not run through Nest's ConfigModule), so
// `.env` isn't loaded automatically the way it is inside the app — without
// this, `process.env.DATABASE_URL` is `undefined`, which is exactly what
// causes the "SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a
// string" error from `pg` (it tried to connect with an undefined connection
// string). Loading dotenv here first fixes that.
import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { seedSystem } from './01-system.seed';
import { seedRbac } from './03-rbac.seed';
import { seedSuperAdmin } from './04-super-admin.seed';
import { seedLocations } from './05-locations.seed';
import { seedTaxonomy } from './06-taxonomy.seed';
import { seedInventory } from './07-inventory.seed';
import { seedProducts } from './08-products.seed';
import { seedShippingAndTax } from './09-shipping-tax.seed';
import { seedMembershipAndMarketing } from './10-membership-marketing.seed';
import { seedCmsAndSupport } from './11-cms-support.seed';
import { seedDemoUsersAndOrders } from './12-demo-users-orders.seed';
import { seedAuthAndSecurity } from './13-auth-security.seed';
import { seedPurchasing } from './14-purchasing.seed';
import { seedCartAndReturns } from './15-cart-returns.seed';
import { seedLoyaltyAndAffiliate } from './16-loyalty-affiliate.seed';
import { seedFinanceExtra } from './17-finance-extra.seed';
import { seedNotificationsAndMedia } from './18-notifications-media.seed';
import { seedPlatformAndWebhooks } from './19-platform-webhooks.seed';

// Your generator block uses `provider = "prisma-client"` (the new unified
// TypeScript client). That generator drops the old `datasourceUrl` /
// `datasources` constructor options entirely — PrismaClientOptions on this
// generation genuinely does not have them (hence the TS2353 errors on both).
// Since your `datasource db` block also has no `url = env(...)`, you MUST
// connect via a driver adapter instead. For postgresql that's
// `@prisma/adapter-pg` (install it if you haven't: `npm i @prisma/adapter-pg pg`).
//
// If your own `prisma.service.ts` already constructs PrismaClient with an
// `adapter` (or a different adapter package, e.g. `@prisma/adapter-neon`),
// copy that exact construction here instead — it's the ground truth for
// this generated client.
if (!process.env.DATABASE_URL) {
  throw new Error(
    '[seed] DATABASE_URL is not set. Make sure a `.env` file with DATABASE_URL exists in the ' +
      'directory you run this script FROM (your project root — `dotenv/config` loads `.env` ' +
      'relative to process.cwd(), not relative to this file). If your env var has a different ' +
      'name, either rename it to DATABASE_URL or change the line below.',
  );
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding Deraigo — full 01→19 sequence...\n');

  // ── 01-04 · Core / boot (idempotent — safe to re-run) ──
  await seedSystem(prisma);
  await seedRbac(prisma);
  await seedSuperAdmin(prisma);

  // ── 05-09 · Foundation: locations, taxonomy, inventory, catalog, shipping ──
  await seedLocations(prisma);
  await seedTaxonomy(prisma);
  await seedInventory(prisma);
  await seedProducts(prisma);
  await seedShippingAndTax(prisma);

  // ── 10-11 · Commerce config: membership/marketing base, CMS ──
  await seedMembershipAndMarketing(prisma);
  await seedCmsAndSupport(prisma);

  // ── 12-13 · People: demo customers, 2nd ADMIN staff user, auth trail ──
  await seedDemoUsersAndOrders(prisma);
  await seedAuthAndSecurity(prisma);

  // ── 14-18 · Depends on products/warehouses/customers/orders existing ──
  await seedPurchasing(prisma);
  await seedCartAndReturns(prisma);
  await seedLoyaltyAndAffiliate(prisma);
  await seedFinanceExtra(prisma);
  await seedNotificationsAndMedia(prisma);

  // ── 19 · Platform/system plumbing — no dependencies on the above ──
  await seedPlatformAndWebhooks(prisma);

  console.log(
    '\n✅ Deraigo seeding complete (01→19) — every schema module now has sample data.',
  );
}

main()
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
