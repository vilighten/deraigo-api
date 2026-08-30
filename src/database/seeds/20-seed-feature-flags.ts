import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { FEATURE_FLAGS_SEED } from './data/constants';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing');
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding FeatureFlags only...');
  for (const f of FEATURE_FLAGS_SEED) {
    await prisma.featureFlag.upsert({
      where: { key: f.key },
      update: {},
      create: {
        key: f.key,
        name: f.name,
        isEnabledStore: (f as any).isEnabledStore ?? false,
        isEnabledInsider: (f as any).isEnabledInsider ?? false,
        isEnabledAdmin: (f as any).isEnabledAdmin ?? false,
      },
    });
  }
  console.log(`✅ ${FEATURE_FLAGS_SEED.length} feature flags seeded`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
