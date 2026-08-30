import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  ShippingMethodType,
} from '../../generated/prisma/client';

const logger = new Logger('seedShippingTax');

export async function seedShippingAndTax(prisma: PrismaClient): Promise<void> {
  // ── Carriers (common Pakistani couriers) ──
  const carriers = [
    {
      name: 'TCS',
      code: 'TCS',
      trackingUrl: 'https://www.tcsexpress.com/track/{trackingNumber}',
    },
    {
      name: 'Leopards Courier',
      code: 'LEOPARDS',
      trackingUrl: 'https://leopardscourier.com/tracking/{trackingNumber}',
    },
    {
      name: 'PostEx',
      code: 'POSTEX',
      trackingUrl: 'https://postex.pk/tracking/{trackingNumber}',
    },
    {
      name: 'M&P (Call Courier)',
      code: 'MNP',
      trackingUrl: 'https://mnp.com.pk/track/{trackingNumber}',
    },
  ];
  for (const c of carriers) {
    await prisma.carrier.upsert({
      where: { name: c.name },
      update: {},
      create: { ...c, isActive: true },
    });
  }
  const tcs = await prisma.carrier.findUniqueOrThrow({
    where: { name: 'TCS' },
  });
  const leopards = await prisma.carrier.findUniqueOrThrow({
    where: { name: 'Leopards Courier' },
  });

  // ── Shipping methods ──
  const standard = await prisma.shippingMethod.upsert({
    where: { code: 'STANDARD' },
    update: {},
    create: {
      name: 'Standard Delivery',
      code: 'STANDARD',
      type: ShippingMethodType.STANDARD,
      description: '3-5 business days',
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      carrierId: leopards.id,
    },
  });
  const express = await prisma.shippingMethod.upsert({
    where: { code: 'EXPRESS' },
    update: {},
    create: {
      name: 'Express Delivery',
      code: 'EXPRESS',
      type: ShippingMethodType.EXPRESS,
      description: '1-2 business days',
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
      carrierId: tcs.id,
    },
  });

  // ── Shipping zones mapped to Pakistani cities ──
  const zoneDefs: Array<{ name: string; cities: string[] }> = [
    { name: 'Lahore Metro', cities: ['Lahore'] },
    { name: 'Karachi Metro', cities: ['Karachi'] },
    {
      name: 'Rest of Punjab',
      cities: [
        'Faisalabad',
        'Rawalpindi',
        'Multan',
        'Gujranwala',
        'Sialkot',
        'Bahawalpur',
      ],
    },
    {
      name: 'Rest of Pakistan',
      cities: [
        'Islamabad',
        'Peshawar',
        'Quetta',
        'Hyderabad',
        'Sukkur',
        'Abbottabad',
        'Mardan',
        'Gwadar',
        'Larkana',
        'Gilgit',
        'Skardu',
        'Muzaffarabad',
        'Mirpur',
      ],
    },
  ];

  for (const zoneDef of zoneDefs) {
    const cityRows = await prisma.city.findMany({
      where: { name: { in: zoneDef.cities } },
    });

    const zone = await prisma.shippingZone.upsert({
      where: { name: zoneDef.name },
      update: { cities: { set: cityRows.map((c) => ({ id: c.id })) } },
      create: {
        name: zoneDef.name,
        isActive: true,
        cities: { connect: cityRows.map((c) => ({ id: c.id })) },
      },
    });

    const isMetro = zoneDef.name.includes('Metro');
    const standardPrice = isMetro
      ? 150
      : zoneDef.name === 'Rest of Punjab'
        ? 200
        : 300;
    const expressPrice = standardPrice + 250;

    // findFirst + create rather than upsert: the (zoneId, methodId, minWeight)
    // unique is awkward to target directly when minWeight is null.
    const existingStandard = await prisma.shippingRate.findFirst({
      where: { zoneId: zone.id, methodId: standard.id },
    });
    if (!existingStandard) {
      await prisma.shippingRate.create({
        data: {
          zoneId: zone.id,
          methodId: standard.id,
          price: standardPrice,
          freeAbove: 5000,
          isActive: true,
        },
      });
    }

    const existingExpress = await prisma.shippingRate.findFirst({
      where: { zoneId: zone.id, methodId: express.id },
    });
    if (!existingExpress) {
      await prisma.shippingRate.create({
        data: {
          zoneId: zone.id,
          methodId: express.id,
          price: expressPrice,
          isActive: true,
        },
      });
    }
  }

  // ── Tax rates (Pakistan sales tax is provincial — rates are illustrative) ──
  const taxDefs = [
    { stateName: 'Punjab', rate: 5 },
    { stateName: 'Sindh', rate: 13 },
    { stateName: 'Khyber Pakhtunkhwa', rate: 8 },
    { stateName: 'Balochistan', rate: 8 },
    { stateName: 'Islamabad Capital Territory', rate: 5 },
  ];
  for (const t of taxDefs) {
    const state = await prisma.state.findFirst({
      where: { name: t.stateName },
    });
    if (!state) continue;
    const existing = await prisma.taxRate.findFirst({
      where: { stateId: state.id, isActive: true },
    });
    if (!existing) {
      await prisma.taxRate.create({
        data: {
          name: `Sales Tax - ${t.stateName}`,
          stateId: state.id,
          ratePercentage: t.rate,
          isActive: true,
        },
      });
    }
  }
  // National fallback row (stateId = null)
  const nationalFallback = await prisma.taxRate.findFirst({
    where: { stateId: null, isActive: true },
  });
  if (!nationalFallback) {
    await prisma.taxRate.create({
      data: {
        name: 'Sales Tax - Default',
        stateId: null,
        ratePercentage: 5,
        isActive: true,
      },
    });
  }

  logger.log(
    'Seeded carriers, shipping methods, zones, rates, and provincial tax rates.',
  );
}
