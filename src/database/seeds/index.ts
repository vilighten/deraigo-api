import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';

import { seedSystem } from './01-system.seed';
import { seedRbac } from './02-rbac.seed';
import { seedSuperAdmin } from './03-super-admin.seed';
import { seedLocations } from './04-locations.seed';
import { seedTaxonomy } from './05-taxonomy.seed';
import { seedInventory } from './06-inventory.seed';
import { seedProducts } from './07-products.seed';
import { seedShippingAndTax } from './08-shipping-tax.seed';
import { seedMembershipAndMarketing } from './09-membership-marketing.seed';
import { seedCmsAndSupport } from './10-cms-support.seed';
import { seedDemoUsersAndOrders } from './11-demo-users-orders.seed';
import { seedAuthAndSecurity } from './12-auth-security.seed';
import { seedPurchasing } from './13-purchasing.seed';
import { seedCartAndReturns } from './14-cart-returns.seed';
import { seedLoyaltyAndAffiliate } from './15-loyalty-affiliate.seed';
import { seedFinanceExtra } from './16-finance-extra.seed';
import { seedNotificationsAndMedia } from './17-notifications-media.seed';
import { seedPlatformAndWebhooks } from './18-platform-webhooks.seed';

if (!process.env.DATABASE_URL) {
  throw new Error('[seed] DATABASE_URL is not set.');
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding Deraigo — full 01→19...\n');

  await seedSystem(prisma);
  await seedRbac(prisma);
  await seedSuperAdmin(prisma);
  await seedLocations(prisma);
  await seedTaxonomy(prisma);
  await seedInventory(prisma);
  await seedProducts(prisma);
  await seedShippingAndTax(prisma);
  await seedMembershipAndMarketing(prisma);
  await seedCmsAndSupport(prisma);
  await seedDemoUsersAndOrders(prisma);
  await seedAuthAndSecurity(prisma);
  await seedPurchasing(prisma);
  await seedCartAndReturns(prisma);
  await seedLoyaltyAndAffiliate(prisma);
  await seedFinanceExtra(prisma);
  await seedNotificationsAndMedia(prisma);
  await seedPlatformAndWebhooks(prisma);

  console.log('\n Seeding complete (01→19).');
}

main()
  .catch((err) => {
    console.error(' Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
