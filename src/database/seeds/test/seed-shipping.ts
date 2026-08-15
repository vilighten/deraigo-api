import { Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedShipping');
const d = (n: number) => new Prisma.Decimal(n);

/**
 * Carriers, shipping methods, zones, rates.
 * Idempotent via unique name/code.
 */
export async function seedShipping(prisma: PrismaClient) {
  const tcs = await prisma.carrier.upsert({
    where: { name: 'TCS' },
    update: {},
    create: {
      name: 'TCS',
      code: 'TCS',
      trackingUrl: 'https://www.tcsexpress.com/track/{trackingNumber}',
      isActive: true,
    },
  });
  const leopards = await prisma.carrier.upsert({
    where: { name: 'Leopards Courier' },
    update: {},
    create: {
      name: 'Leopards Courier',
      code: 'LEOPARDS',
      trackingUrl: 'https://www.leopardscourier.com/tracking/{trackingNumber}',
      isActive: true,
    },
  });
  await prisma.carrier.upsert({
    where: { name: 'Call Courier' },
    update: {},
    create: { name: 'Call Courier', code: 'CALL', isActive: true },
  });

  const methodStd = await prisma.shippingMethod.upsert({
    where: { code: 'STD' },
    update: {},
    create: {
      name: 'Standard Delivery (3-5 days)',
      code: 'STD',
      type: 'STANDARD',
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      carrierId: tcs.id,
      isActive: true,
    },
  });
  const methodExp = await prisma.shippingMethod.upsert({
    where: { code: 'EXP' },
    update: {},
    create: {
      name: 'Express (1-2 days)',
      code: 'EXP',
      type: 'EXPRESS',
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
      carrierId: leopards.id,
      isActive: true,
    },
  });
  await prisma.shippingMethod.upsert({
    where: { code: 'SAME' },
    update: {},
    create: {
      name: 'Same Day (Lahore/Karachi/ISB)',
      code: 'SAME',
      type: 'SAME_DAY',
      estimatedDaysMin: 0,
      estimatedDaysMax: 1,
      isActive: true,
    },
  });

  const zoneMajor = await prisma.shippingZone.upsert({
    where: { name: 'Major Cities' },
    update: {},
    create: { name: 'Major Cities', isActive: true },
  });
  const zoneRest = await prisma.shippingZone.upsert({
    where: { name: 'Rest of Pakistan' },
    update: {},
    create: { name: 'Rest of Pakistan', isActive: true },
  });

  // Rates — check existence then create (no unique on all fields except zone+method+minWeight)
  const rateDefs = [
    {
      zoneId: zoneMajor.id,
      methodId: methodStd.id,
      price: 150,
      freeAbove: 5000,
    },
    {
      zoneId: zoneMajor.id,
      methodId: methodExp.id,
      price: 350,
      freeAbove: 8000,
    },
    {
      zoneId: zoneRest.id,
      methodId: methodStd.id,
      price: 250,
      freeAbove: 5000,
    },
    {
      zoneId: zoneRest.id,
      methodId: methodExp.id,
      price: 450,
      freeAbove: null,
    },
  ];

  for (const r of rateDefs) {
    const existing = await prisma.shippingRate.findFirst({
      where: {
        zoneId: r.zoneId,
        methodId: r.methodId,
        minWeight: null,
      },
    });
    if (!existing) {
      await prisma.shippingRate.create({
        data: {
          zoneId: r.zoneId,
          methodId: r.methodId,
          price: d(r.price),
          freeAbove: r.freeAbove != null ? d(r.freeAbove) : null,
          isActive: true,
        },
      });
    }
  }

  logger.log('Shipping carriers, methods, zones & rates seeded.');
}
