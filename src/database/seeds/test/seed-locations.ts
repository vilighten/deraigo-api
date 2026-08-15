import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedLocations');

/**
 * Countries → States → Cities (Pakistan-focused).
 * Idempotent via unique name/isoCode lookups.
 */
export async function seedLocations(prisma: PrismaClient) {
  const pakistan = await prisma.country.upsert({
    where: { isoCode: 'PK' },
    update: {},
    create: { name: 'Pakistan', isoCode: 'PK', phoneCode: '+92' },
  });
  await prisma.country.upsert({
    where: { isoCode: 'AE' },
    update: {},
    create: { name: 'United Arab Emirates', isoCode: 'AE', phoneCode: '+971' },
  });
  await prisma.country.upsert({
    where: { isoCode: 'SA' },
    update: {},
    create: { name: 'Saudi Arabia', isoCode: 'SA', phoneCode: '+966' },
  });

  const stateDefs = [
    { name: 'Punjab', countryId: pakistan.id },
    { name: 'Sindh', countryId: pakistan.id },
    { name: 'Khyber Pakhtunkhwa', countryId: pakistan.id },
    { name: 'Balochistan', countryId: pakistan.id },
    { name: 'Islamabad Capital Territory', countryId: pakistan.id },
  ];

  const states: Record<string, string> = {};
  for (const s of stateDefs) {
    const row = await prisma.state.upsert({
      where: { name_countryId: { name: s.name, countryId: s.countryId } },
      update: {},
      create: s,
    });
    states[s.name] = row.id;
  }

  const cityDefs = [
    { name: 'Lahore', state: 'Punjab' },
    { name: 'Faisalabad', state: 'Punjab' },
    { name: 'Rawalpindi', state: 'Punjab' },
    { name: 'Multan', state: 'Punjab' },
    { name: 'Gujranwala', state: 'Punjab' },
    { name: 'Sialkot', state: 'Punjab' },
    { name: 'Bahawalpur', state: 'Punjab' },
    { name: 'Sargodha', state: 'Punjab' },
    { name: 'Karachi', state: 'Sindh' },
    { name: 'Hyderabad', state: 'Sindh' },
    { name: 'Sukkur', state: 'Sindh' },
    { name: 'Larkana', state: 'Sindh' },
    { name: 'Peshawar', state: 'Khyber Pakhtunkhwa' },
    { name: 'Mardan', state: 'Khyber Pakhtunkhwa' },
    { name: 'Abbottabad', state: 'Khyber Pakhtunkhwa' },
    { name: 'Quetta', state: 'Balochistan' },
    { name: 'Islamabad', state: 'Islamabad Capital Territory' },
  ];

  for (const c of cityDefs) {
    await prisma.city.upsert({
      where: {
        name_stateId: { name: c.name, stateId: states[c.state] },
      },
      update: {},
      create: {
        name: c.name,
        stateId: states[c.state],
        countryId: pakistan.id,
      },
    });
  }

  logger.log('Locations seeded (PK provinces + cities).');
  return { pakistanId: pakistan.id, states };
}
