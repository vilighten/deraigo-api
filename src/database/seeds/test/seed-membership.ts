import { Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedMembership');
const d = (n: number) => new Prisma.Decimal(n);

/**
 * Membership plans (Insider Basic / Gold / Platinum).
 * Idempotent via unique plan name.
 */
export async function seedMembership(prisma: PrismaClient) {
  await prisma.membershipPlan.upsert({
    where: { name: 'Insider Basic' },
    update: {},
    create: {
      name: 'Insider Basic',
      description: 'Entry-level membership with reward points',
      price: d(999),
      durationDays: 30,
      features: {
        freeShipping: false,
        pointsMultiplier: 1,
        exclusiveSales: true,
      },
      isActive: true,
    },
  });

  await prisma.membershipPlan.upsert({
    where: { name: 'Insider Gold' },
    update: {},
    create: {
      name: 'Insider Gold',
      description: 'Premium — free shipping + 2x points',
      price: d(2499),
      durationDays: 90,
      features: {
        freeShipping: true,
        pointsMultiplier: 2,
        exclusiveSales: true,
        earlyAccess: true,
      },
      isActive: true,
    },
  });

  await prisma.membershipPlan.upsert({
    where: { name: 'Insider Platinum' },
    update: {},
    create: {
      name: 'Insider Platinum',
      description: 'Annual VIP membership',
      price: d(7999),
      durationDays: 365,
      features: {
        freeShipping: true,
        pointsMultiplier: 3,
        exclusiveSales: true,
        earlyAccess: true,
        personalStylist: true,
      },
      isActive: true,
    },
  });

  logger.log('Membership plans seeded.');
}
