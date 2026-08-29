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
 *
 * NOTE on the Setting payload below: `prisma.setting.create({ data: {} })`
 * previously created the row using nothing but the schema's bare column
 * defaults — storeName ended up "Deraigo" (matches the @default), but
 * supportEmail/phone/whatsapp, social links, logo/favicon, SEO meta, and
 * enabledPaymentMethods (bare default is just `["COD"]`) were all left
 * null/empty even though Deraigo is known to run Stripe + JazzCash +
 * Easypaisa alongside COD. That's a real gap: those fields are what admin
 * dashboards and the storefront footer read on day one. This version fills
 * every column with a real starting value instead of relying on defaults.
 * SUPPORT_EMAIL / SUPPORT_PHONE / SUPPORT_WHATSAPP / WEBSITE_URL are read
 * from env with sane fallbacks — replace the fallbacks (or set the env
 * vars) with your real support contact before going to production; the
 * social links and logo/favicon URLs are left null on purpose (no
 * placeholder — set real ones from the Admin Panel once assets exist).
 */
export async function seedSystem(prisma: PrismaClient): Promise<void> {
  const settingCount = await prisma.setting.count();
  if (settingCount === 0) {
    await prisma.setting.create({
      data: {
        // Store identity
        storeName: 'Deraigo',
        storeDescription:
          'Deraigo is a Pakistan-based activewear and undergarments brand built for everyday movement.',
        primaryColor: '#0A0A0A',
        secondaryColor: '#FFFFFF',
        websiteUrl: process.env.STORE_WEBSITE_URL ?? 'https://www.deraigo.com',

        // Support
        supportEmail: process.env.SUPPORT_EMAIL ?? 'support@deraigo.com',
        supportPhone: process.env.SUPPORT_PHONE ?? '+92-315-7041545',
        supportWhatsapp: process.env.SUPPORT_WHATSAPP ?? '+92-317-6449530',
        address:
          'Deraigo HQ, Kashmir Pull Canal Road, Faisalabad, Punjab, Pakistan',

        // Commerce
        currency: 'PKR',
        taxPercentage: 5, // national fallback — see TaxRate for province-level rates seeded in 09
        shippingCharges: 200,
        freeShippingThreshold: 5000,
        codCharges: 100,
        enabledPaymentMethods: ['COD', 'STRIPE', 'JAZZCASH', 'EASYPAISA'],
        returnPeriodDays: 7,

        // Referral
        referralEnabled: true,
        referralBonus: 500,
        referralCommissionPercentage: 5,

        // Membership
        membershipEnabled: true,
        defaultMembershipDurationDays: 365,

        // Withdrawals
        withdrawalsEnabled: true,
        minimumWithdrawalAmount: 1000,
        withdrawalFeePercentage: 0,

        // Leaderboard
        leaderboardEnabled: true,
        leaderboardRewardEnabled: false,

        // Platform
        registrationEnabled: true,
        maintenanceMode: false,

        // SEO
        metaTitle: 'Deraigo | Activewear & Undergarments, Made for Pakistan',
        metaDescription:
          'Shop Deraigo activewear, sports bras, leggings, and undergarments — designed for everyday movement, delivered across Pakistan.',
      },
    });
    logger.log('Created Setting row with real Deraigo store configuration.');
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
