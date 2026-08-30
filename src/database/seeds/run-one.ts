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

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const runners: Record<string, (p: PrismaClient) => Promise<void>> = {
  '01': seedSystem,
  '02': seedRbac,
  '03': seedSuperAdmin,
  '04': seedLocations,
  '05': seedTaxonomy,
  '06': seedInventory,
  '07': seedProducts,
  '08': seedShippingAndTax,
  '09': seedMembershipAndMarketing,
  '10': seedCmsAndSupport,
  '11': seedDemoUsersAndOrders,
  '12': seedAuthAndSecurity,
  '13': seedPurchasing,
  '14': seedCartAndReturns,
  '15': seedLoyaltyAndAffiliate,
  '16': seedFinanceExtra,
  '17': seedNotificationsAndMedia,
  '18': seedPlatformAndWebhooks,
};

async function main() {
  const arg = process.argv[2];
  if (!arg || !runners[arg]) {
    console.log('Usage: npm run seed:one -- <01|03|04|...|19>');
    console.log('Available:', Object.keys(runners).join(', '));
    process.exit(1);
  }
  console.log(`🌱 Running seed ${arg} only...`);
  await runners[arg](prisma);
  console.log(` Seed ${arg} done.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
