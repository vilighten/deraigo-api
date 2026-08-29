import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../generated/prisma/client';
import { PAKISTAN, PK_STATES } from './data/constants';

const logger = new Logger('seedLocations');

/**
 * Seeds Module 2 · Profile & Location — Pakistan only, since Deraigo
 * currently ships domestically. Idempotent via upsert on unique fields.
 */
export async function seedLocations(prisma: PrismaClient): Promise<void> {
  const country = await prisma.country.upsert({
    where: { isoCode: PAKISTAN.isoCode },
    update: {},
    create: {
      name: PAKISTAN.name,
      isoCode: PAKISTAN.isoCode,
      phoneCode: PAKISTAN.phoneCode,
    },
  });

  for (const stateDef of PK_STATES) {
    const state = await prisma.state.upsert({
      where: { name_countryId: { name: stateDef.name, countryId: country.id } },
      update: {},
      create: { name: stateDef.name, countryId: country.id },
    });

    for (const cityName of stateDef.cities) {
      await prisma.city.upsert({
        where: { name_stateId: { name: cityName, stateId: state.id } },
        update: {},
        create: { name: cityName, stateId: state.id, countryId: country.id },
      });
    }
  }

  logger.log(
    `Seeded Pakistan: ${PK_STATES.length} provinces, ${PK_STATES.reduce((n, s) => n + s.cities.length, 0)} cities.`,
  );
}
