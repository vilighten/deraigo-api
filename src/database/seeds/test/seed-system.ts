import { Logger } from '@nestjs/common';
import { PrismaClient, ChannelType } from '../../../generated/prisma/client';

const logger = new Logger('seedSystem');

/**
 * Two things the app cannot run without:
 *   - Setting expects exactly one row (see schema doc comment on Setting —
 *     "service layer must always upsert the one known row"). TaxService's
 *     fallback resolution step reads it directly.
 *   - The three baseline Channels (store/insider/admin) that Order.channelKey
 *     defaults to and the future `channels` module manages. B2B/marketplace
 *     channels are added later as ordinary seed rows, not here.
 * Both operations are idempotent — safe alongside seedRbac/seedSuperAdmin
 * on every boot.
 */
export async function seedSystem(prisma: PrismaClient): Promise<void> {
  const settingCount = await prisma.setting.count();
  if (settingCount === 0) {
    await prisma.setting.create({
      data: {
        storeName: 'Deraigo',
        storeDescription:
          'Premium Pakistani fashion — kurtas, lawn, pret, activewear & more.',
        primaryColor: '#1a1a2e',
        secondaryColor: '#e94560',
        websiteUrl: 'https://deraigo.pk',
        supportEmail: 'support@deraigo.pk',
        supportPhone: '+9242111-DERAIGO',
        supportWhatsapp: '+923001112233',
        address: 'Gulberg III, Lahore, Pakistan',
        currency: 'PKR',
        taxPercentage: 5,
        freeShippingThreshold: 5000,
        enabledPaymentMethods: [
          'COD',
          'JAZZCASH',
          'EASYPAISA',
          'CARD',
          'WALLET',
        ],
        returnPeriodDays: 7,
        referralEnabled: true,
        referralBonus: 500,
        membershipEnabled: true,
        withdrawalsEnabled: true,
        minimumWithdrawalAmount: 1000,
        registrationEnabled: true,
        maintenanceMode: false,
        metaTitle: 'Deraigo — Premium Pakistani Fashion',
        metaDescription:
          'Shop kurtas, lawn suits, activewear & accessories online. Free shipping over Rs 5,000.',
      },
    });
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

  logger.log('Channels upserted (store / insider / admin).');
}
