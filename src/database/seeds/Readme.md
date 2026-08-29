# Deraigo — Full Seed Sequence (01 → 19)

Every seed module — core/boot seeders plus the full dummy/dev dataset —
in a single ordered sequence. Every model in `schema.prisma` has at least a
handful of rows by the time `19` finishes.

Confirmed working against this project's actual setup: `provider =
"prisma-client"` generator (driver-adapter based, `@prisma/adapter-pg`),
run via `tsx` from `src/database/seeds/`.

## The sequence

| #   | File                              | Type                           | Models seeded                                                                                                                                                                                                                                                        |
| --- | --------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `01-system.seed.ts`               | **core (boot)**                | `Setting`, `Channel`                                                                                                                                                                                                                                                 |
| 02  | `02-rbac.seed-data.ts`            | core (data only, no DB writes) | Role/permission catalog definitions — 7 roles: SUPER_ADMIN, ADMIN, INVENTORY_MANAGER, SUPPORT_AGENT, MARKETING_MANAGER, FINANCE_MANAGER, CONTENT_EDITOR                                                                                                              |
| 03  | `03-rbac.seed.ts`                 | **core (boot)**                | `Permission`, `Role`, `RolePermission`                                                                                                                                                                                                                               |
| 04  | `04-super-admin.seed.ts`          | **core (boot)**                | `User` (Super Admin), `Profile`, `UserRole`                                                                                                                                                                                                                          |
| 05  | `05-locations.seed.ts`            | dev                            | `Country`, `State`, `City`                                                                                                                                                                                                                                           |
| 06  | `06-taxonomy.seed.ts`             | dev                            | `Brand`, `Color`, `Size`, `Category`, `Collection`, `Tag`                                                                                                                                                                                                            |
| 07  | `07-inventory.seed.ts`            | dev                            | `Warehouse`, `Supplier`                                                                                                                                                                                                                                              |
| 08  | `08-products.seed.ts`             | dev                            | `Product`, `ProductVariant`, `ProductImage`, `WarehouseStock`, `StockMovement`                                                                                                                                                                                       |
| 09  | `09-shipping-tax.seed.ts`         | dev                            | `Carrier`, `ShippingMethod`, `ShippingZone`, `ShippingRate`, `TaxRate`                                                                                                                                                                                               |
| 10  | `10-membership-marketing.seed.ts` | dev                            | `MembershipPlan`, `PointRule`, `CustomerGroup`, `Coupon`, `FlashSale`, `FlashSaleItem`, `Banner`, `Newsletter`                                                                                                                                                       |
| 11  | `11-cms-support.seed.ts`          | dev                            | `Page`, `FaqItem`, `Announcement`, `Blog`, `KnowledgeBaseArticle`, `NotificationTemplate`                                                                                                                                                                            |
| 12  | `12-demo-users-orders.seed.ts`    | dev                            | Demo `User`s (customers), `Profile`, `Address`, `Wallet`, `WalletTransaction`, `Wishlist`, `Review`, `Order`, `OrderItem`, `OrderTimeline`, `Invoice`, `SupportTicket`, `SupportTicketMessage`, `NotificationPreference`, `UserPreference`                           |
| 13  | `13-auth-security.seed.ts`        | dev                            | One staff `User` per role (ADMIN, INVENTORY_MANAGER, SUPPORT_AGENT, MARKETING_MANAGER, FINANCE_MANAGER, CONTENT_EDITOR), `TwoFactorAuth`, `BlockedIp`, `Session`, `RefreshToken`, `LoginHistory`, `Device`, `ActivityLog`, `AuditLog`, `EmailVerification`, `OtpLog` |
| 14  | `14-purchasing.seed.ts`           | dev                            | `StockTransfer`, `PurchaseOrder`, `PurchaseOrderItem`                                                                                                                                                                                                                |
| 15  | `15-cart-returns.seed.ts`         | dev                            | `Bag`, `BagItem`, `AbandonedBag`, `ReturnRequest`, `ReturnItem`, `OrderRefund`, `CouponUsage`                                                                                                                                                                        |
| 16  | `16-loyalty-affiliate.seed.ts`    | dev                            | `UserMembership`, `PointsTransaction`, `Affiliate`, `AffiliatePayout`, `Campaign`                                                                                                                                                                                    |
| 17  | `17-finance-extra.seed.ts`        | dev                            | `StoreCredit`, `StoreCreditTransaction`, `WithdrawalRequest`, `GiftCard`, `GiftCardTransaction`, `PaymentTransaction`                                                                                                                                                |
| 18  | `18-notifications-media.seed.ts`  | dev                            | `Notification`, `NotificationDelivery`, `PushToken`, `Media`, `FileUpload`                                                                                                                                                                                           |
| 19  | `19-platform-webhooks.seed.ts`    | dev                            | `Redirect`, `IntegrationSetting`, `FeatureFlag`, `ConsentLog`, `DataDeletionRequest`, `ApiKey`, `WebhookSubscription`, `WebhookLog`, `WebhookEvent`                                                                                                                  |

Plus:

- `data/constants.ts` — shared data (Pakistan locations, colors, sizes, real
  `images.unsplash.com` photo IDs). Not a seeder itself — imported by 05, 06,
  08, 18.
- `seeder.service.ts` — your NestJS `OnApplicationBootstrap` hook. Only wires
  up **01, 03, 04** (the boot-critical trio). Its runtime behavior is
  unchanged from your original.
- `index.ts` — standalone script that runs the full **01 → 19** sequence in
  order, connecting to Postgres itself via a driver adapter (see below). Use
  this for a one-shot "set up everything from an empty database" run on
  dev/staging.

## Why 01-04 stay separate from 05-19 in practice

Numbering is one continuous sequence for readability, but **01/03/04 are
still the only ones wired into app boot** via `seeder.service.ts` — they're
cheap, idempotent, and safe to run on every deploy (they only ever add
missing rows, never touch data an admin has since changed).

**05-19 are dummy/demo data** — Pakistani cities, fake customers, fake
orders, fake gift-card PINs, etc. Never wire these into
`onApplicationBootstrap`. Run them deliberately, once, against a dev or
staging database via `index.ts`.

## How to install & run (tested working steps)

1. **Place the files.** Copy this whole folder into
   `src/database/seeds/` in your **deraigo-api** repo (matching your actual
   project layout). Every file's relative import
   `from '../../generated/prisma/client'` needs to resolve to
   `src/generated/prisma/client` — that's already correct for this path;
   adjust the `../..` only if you place the folder somewhere else.

2. **`seeder.service.ts`** already imports the renamed `01-system.seed`,
   `03-rbac.seed`, `04-super-admin.seed` — no changes needed there beyond
   confirming it sits next to `PrismaService` as before.

3. **Install the driver adapter.** Your `schema.prisma` generator uses
   `provider = "prisma-client"` (the new unified TypeScript client) with no
   `url = env(...)` in the `datasource` block. That generator does **not**
   support the old `datasourceUrl` / `datasources` constructor options —
   PrismaClientOptions genuinely doesn't have them. Connection happens
   through a **driver adapter** instead:

   ```powershell
   npm install @prisma/adapter-pg pg
   ```

   `index.ts` already does this correctly:

   ```ts
   const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
   const prisma = new PrismaClient({ adapter });
   ```

   If your own `prisma.service.ts` uses a different adapter (e.g.
   `@prisma/adapter-neon`), match that instead — it's the ground truth for
   this generated client.

4. **Env vars.** `index.ts` is a standalone script, so — unlike the Nest app,
   which loads `.env` via `ConfigModule` — it loads `.env` itself via
   `import 'dotenv/config'` (already at the top of the file). Make sure:
   - `dotenv` is installed: `npm install dotenv` (usually already present as
     a transitive dependency, but install it directly to be safe).
   - A `.env` file with `DATABASE_URL=postgresql://user:pass@host:5432/db`
     exists in the directory you run the command **from** (your project
     root — dotenv loads relative to `process.cwd()`, not relative to this
     file).
   - If your env var is named something other than `DATABASE_URL`, either
     rename it or edit the last lines of `index.ts` to match. If it's
     missing, `index.ts` now throws a clear error naming the problem instead
     of the cryptic `pg` "SASL... client password must be a string" error.

5. **Run it with `tsx`, not `ts-node`.** The generated client's internal
   files (e.g. `internal/class.ts`) are imported with a `.js` extension
   pointing at a `.ts` file — standard TypeScript NodeNext/ESM convention,
   but plain `ts-node` (CommonJS mode) can't resolve it and fails with
   `Cannot find module './internal/class.js'`. `tsx` (esbuild-based) handles
   this correctly out of the box:
   ```powershell
   npm install -D tsx
   npx tsx src/database/seeds/index.ts
   ```
   Optionally add a script to `package.json`:
   ```json
   "scripts": {
     "seed:dev": "tsx src/database/seeds/index.ts"
   }
   ```
   then just run `npm run seed:dev`.

Every seeder is idempotent (upsert / find-then-create, or find-then-skip for
demo users — see the note on `12` below), so re-running `index.ts` is always
safe.

### Note on `12-demo-users-orders.seed.ts`

The dedupe check looks up each demo customer by **email, phone, and
username** (not just email) before creating them, and skips with a log line
if any of the three already exists on a different account. This avoids a
`P2002` unique-constraint crash on `phone` if a prior partial run, or any
pre-existing account in your database, already used one of the demo phone
numbers.

## Why images.unsplash.com and not source.unsplash.com

`source.unsplash.com` was fully shut down by Unsplash in June 2024 — any seed
using it renders broken images. This pack uses real, verified
`images.unsplash.com/photo-<id>` CDN URLs pulled directly from live Unsplash
photo pages, with `?auto=format&fit=crop&w=...&h=...&q=80` sizing params.

## Demo logins

- **Customers** (all share password `Deraigo@12345`): `fatima.khan@example.pk`,
  `ahmed.raza@example.pk`, `ayesha.noor@example.pk`, `bilal.hussain@example.pk`.
- **Staff users** — one per operational role, each with a distinct
  permission set (see `02-rbac.seed-data.ts`):

  | Role              | Email                      | Password                | 2FA |
  | ----------------- | -------------------------- | ----------------------- | --- |
  | ADMIN             | `admin.ops@deraigo.pk`     | `DeraigoAdmin@2026`     | ✅  |
  | INVENTORY_MANAGER | `inventory@deraigo.pk`     | `DeraigoInventory@2026` | —   |
  | SUPPORT_AGENT     | `support.agent@deraigo.pk` | `DeraigoSupport@2026`   | —   |
  | MARKETING_MANAGER | `marketing@deraigo.pk`     | `DeraigoMarketing@2026` | —   |
  | FINANCE_MANAGER   | `finance@deraigo.pk`       | `DeraigoFinance@2026`   | ✅  |
  | CONTENT_EDITOR    | `content@deraigo.pk`       | `DeraigoContent@2026`   | —   |

- **Super Admin** — created by `04-super-admin.seed.ts` from your
  `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_PASSWORD` env
  vars, same as before.

None of these credentials, gift-card PINs, API-key hashes, or bank account
numbers are real — every "secret" in this pack is a hardcoded, clearly-marked
dev/staging placeholder. Rotate or delete this data before it ever touches a
production database.

## Troubleshooting quick-reference

| Error                                                                                                | Cause                                                                  | Fix                                                                                                          |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `Expected 1 arguments, but got 0` on `new PrismaClient()`                                            | Client requires connection config at construction (no `url` in schema) | Use a driver adapter — see step 3 above                                                                      |
| `Object literal may only specify known properties, and 'datasourceUrl'/'datasources' does not exist` | This generator (`provider = "prisma-client"`) removed those options    | Same fix — driver adapter, not a raw URL option                                                              |
| `Cannot find module './internal/class.js'`                                                           | `ts-node` can't resolve NodeNext-style `.js`→`.ts` imports             | Run with `tsx` instead of `ts-node`                                                                          |
| `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`                                 | `DATABASE_URL` was `undefined` when the adapter connected              | Add `import 'dotenv/config'` (already done) and confirm `.env` has `DATABASE_URL`, run from the project root |
| `Unique constraint failed on the fields: (phone)` in `12-demo-users-orders.seed.ts`                  | A different account already uses that phone number                     | Already fixed — dedupe now checks email/phone/username together                                              |
