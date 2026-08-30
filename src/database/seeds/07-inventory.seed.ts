import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../generated/prisma/client';

const logger = new Logger('seedInventory');

export async function seedInventory(prisma: PrismaClient): Promise<void> {
  await prisma.warehouse.upsert({
    where: { name: 'Deraigo Main Warehouse - Lahore' },
    update: {},
    create: {
      name: 'Deraigo Main Warehouse - Lahore',
      address: 'Plot 14, Sundar Industrial Estate',
      city: 'Lahore',
      isActive: true,
      isDefault: true,
    },
  });

  await prisma.warehouse.upsert({
    where: { name: 'Deraigo Karachi Fulfillment Center' },
    update: {},
    create: {
      name: 'Deraigo Karachi Fulfillment Center',
      address: 'Warehouse 7, SITE Area',
      city: 'Karachi',
      isActive: true,
      isDefault: false,
    },
  });

  const suppliers = [
    {
      name: 'Faisalabad Textile Mills',
      contactEmail: 'sales@ftm.pk',
      contactPhone: '+92-41-1112223',
    },
    {
      name: 'Sialkot Activewear Exports',
      contactEmail: 'orders@sialkotactive.pk',
      contactPhone: '+92-52-4445556',
    },
    {
      name: 'Karachi Knitwear Co.',
      contactEmail: 'info@karachiknitwear.pk',
      contactPhone: '+92-21-7778889',
    },
  ];

  for (const s of suppliers) {
    const existing = await prisma.supplier.findFirst({
      where: { name: s.name },
    });
    if (!existing) {
      await prisma.supplier.create({ data: { ...s, isActive: true } });
    }
  }

  logger.log('Seeded 2 warehouses and 3 suppliers.');
}
