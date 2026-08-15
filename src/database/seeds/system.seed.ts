import { Logger } from '@nestjs/common';
import { PrismaClient, ChannelType } from '../../generated/prisma/client';

const logger = new Logger('seedSystem');

/**
 * Two things the app cannot run without:
 *   - Setting expects exactly one row (see schema doc comment on Setting —
 *     "service layer must always upsert the one known row"). TaxService's
 *     fallback resolution step reads it directly.
 *   - The three baseline Channels (store/insider/admin) that Order.channelKey
 *     defaults to and the future `channels` module manages. B2B/marketplace
 *     channels are added later as ordinary seed rows, not here (architecture
 *     doc §8 rule 5).
 * Both operations are idempotent — safe alongside seedRbac/seedSuperAdmin
 * on every boot.
 */
export async function seedSystem(prisma: PrismaClient): Promise<void> {
  const settingCount = await prisma.setting.count();
  if (settingCount === 0) {
    await prisma.setting.create({ data: {} });
    logger.log('Created default Setting row.');
  }

  const channels = [
    { key: 'store', name: 'Public Storefront', type: ChannelType.STORE },
    {
      key: 'insider',
      name: 'Insider Member Portal',
      type: ChannelType.INSIDER,
    },
    { key: 'admin', name: 'Admin Portal', type: ChannelType.ADMIN },
  ];

  for (const channel of channels) {
    await prisma.channel.upsert({
      where: { key: channel.key },
      update: {},
      create: channel,
    });
  }
}
