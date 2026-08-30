import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  ShippingMethodType,
} from '../../generated/prisma/client';

const logger = new Logger('seedShippingAndTax');

export async function seedShippingAndTax(prisma: PrismaClient): Promise<void> {
  for (const c of [
    {
      name: 'TCS',
      code: 'TCS',
      trackingUrl: 'https://www.tcsexpress.com/track/{trackingNumber}',
      isActive: true,
    },
    {
      name: 'Leopards',
      code: 'LEOPARDS',
      trackingUrl: 'https://www.leopardscourier.com/tracking/{trackingNumber}',
      isActive: true,
    },
    {
      name: 'PostEx',
      code: 'POSTEX',
      trackingUrl: 'https://postex.pk/track/{trackingNumber}',
      isActive: true,
    },
  ]) {
    await prisma.carrier.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
  }

  const tcs = await prisma.carrier.findUnique({ where: { name: 'TCS' } });

  for (const m of [
    {
      name: 'Standard Delivery',
      code: 'STANDARD',
      type: ShippingMethodType.STANDARD,
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      isActive: true,
      carrierId: tcs?.id,
    },
    {
      name: 'Express Delivery',
      code: 'EXPRESS',
      type: ShippingMethodType.EXPRESS,
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
      isActive: true,
      carrierId: tcs?.id,
    },
  ]) {
    await prisma.shippingMethod.upsert({
      where: { code: m.code },
      update: {},
      create: m,
    });
  }

  for (const z of [{ name: 'Major Cities' }, { name: 'Rest of Pakistan' }]) {
    await prisma.shippingZone.upsert({
      where: { name: z.name },
      update: {},
      create: { ...z, isActive: true },
    });
  }

  const majorZone = await prisma.shippingZone.findUnique({
    where: { name: 'Major Cities' },
  });
  if (majorZone) {
    await prisma.city.updateMany({
      where: {
        name: {
          in: ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad'],
        },
      },
      data: { shippingZoneId: majorZone.id },
    });
  }

  const standard = await prisma.shippingMethod.findUnique({
    where: { code: 'STANDARD' },
  });
  const express = await prisma.shippingMethod.findUnique({
    where: { code: 'EXPRESS' },
  });
  const major = await prisma.shippingZone.findUnique({
    where: { name: 'Major Cities' },
  });
  const rest = await prisma.shippingZone.findUnique({
    where: { name: 'Rest of Pakistan' },
  });

  if (standard && express && major && rest) {
    for (const r of [
      { methodId: standard.id, zoneId: major.id, price: 200 },
      { methodId: standard.id, zoneId: rest.id, price: 300 },
      { methodId: express.id, zoneId: major.id, price: 450 },
      { methodId: express.id, zoneId: rest.id, price: 650 },
    ]) {
      const exists = await prisma.shippingRate.findFirst({
        where: { methodId: r.methodId, zoneId: r.zoneId, minWeight: null },
      });
      if (!exists) {
        await prisma.shippingRate.create({ data: { ...r, isActive: true } });
      }
    }
  }

  for (const t of [
    { name: 'Punjab GST', ratePercentage: 5, stateName: 'Punjab' },
    { name: 'Sindh GST', ratePercentage: 5, stateName: 'Sindh' },
    { name: 'KPK GST', ratePercentage: 5, stateName: 'Khyber Pakhtunkhwa' },
    { name: 'Balochistan GST', ratePercentage: 5, stateName: 'Balochistan' },
    {
      name: 'ICT GST',
      ratePercentage: 5,
      stateName: 'Islamabad Capital Territory',
    },
  ]) {
    const state = await prisma.state.findFirst({
      where: { name: t.stateName },
    });
    if (!state) continue;
    const existing = await prisma.taxRate.findFirst({
      where: { name: t.name },
    });
    if (!existing) {
      await prisma.taxRate.create({
        data: {
          name: t.name,
          ratePercentage: t.ratePercentage,
          stateId: state.id,
          isActive: true,
        },
      });
    }
  }

  logger.log('Seeded carriers, methods, zones, rates, tax rates.');
}
