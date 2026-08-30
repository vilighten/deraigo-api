import { Logger } from '@nestjs/common';
import { PrismaClient, ChannelType } from '../../generated/prisma/client';

const logger = new Logger('seedSystem');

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
        taxPercentage: 5,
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

  for (const channel of [
    { key: 'store', name: 'Public Storefront', type: ChannelType.STORE },
    {
      key: 'insider',
      name: 'Insider Member Portal',
      type: ChannelType.INSIDER,
    },
    { key: 'admin', name: 'Admin Portal', type: ChannelType.ADMIN },
  ]) {
    await prisma.channel.upsert({
      where: { key: channel.key },
      update: {},
      create: channel,
    });
  }
}
