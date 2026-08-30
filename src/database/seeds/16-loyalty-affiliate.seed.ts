import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  MembershipStatus,
  PointsTransactionType,
  AffiliateStatus,
  AffiliatePayoutStatus,
  CampaignType,
  CampaignStatus,
} from '../../generated/prisma/client';

const logger = new Logger('seedLoyaltyAffiliate');

export async function seedLoyaltyAndAffiliate(
  prisma: PrismaClient,
): Promise<void> {
  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
  });
  const plusPlan = await prisma.membershipPlan.findUnique({
    where: { name: 'Insider Plus' },
  });
  const basicPlan = await prisma.membershipPlan.findUnique({
    where: { name: 'Insider Basic' },
  });

  if (!customers.length || !plusPlan || !basicPlan) {
    logger.warn(
      'Customers/membership plans not found — skipping loyalty/affiliate seed.',
    );
    return;
  }

  // ── UserMembership + PointsTransaction for each demo customer ──
  for (const [i, user] of customers.entries()) {
    const existing = await prisma.userMembership.findFirst({
      where: { userId: user.id },
    });
    if (existing) continue;

    const plan = i % 2 === 0 ? plusPlan : basicPlan;
    const startDate = new Date();
    const endDate = new Date(
      startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000,
    );

    const membership = await prisma.userMembership.create({
      data: {
        userId: user.id,
        planId: plan.id,
        memberId: `DRG-INS-${1000 + i}`,
        status: MembershipStatus.ACTIVE,
        rewardPoints: 150,
        startDate,
        endDate,
      },
    });

    await prisma.pointsTransaction.create({
      data: {
        userMembershipId: membership.id,
        type: PointsTransactionType.EARNED,
        points: 100,
        note: 'Signup bonus',
      },
    });
    await prisma.pointsTransaction.create({
      data: {
        userMembershipId: membership.id,
        type: PointsTransactionType.EARNED,
        points: 50,
        note: 'Points from first order',
      },
    });
  }

  // ── Affiliate program: first customer becomes an affiliate ──
  const affiliateUser = customers[0];
  const existingAffiliate = await prisma.affiliate.findUnique({
    where: { userId: affiliateUser.id },
  });
  const affiliate =
    existingAffiliate ??
    (await prisma.affiliate.create({
      data: {
        userId: affiliateUser.id,
        code: 'FATIMA10',
        status: AffiliateStatus.ACTIVE,
        commissionPercentage: 8,
      },
    }));

  const existingPayout = await prisma.affiliatePayout.findFirst({
    where: { affiliateId: affiliate.id },
  });
  if (!existingPayout) {
    await prisma.affiliatePayout.create({
      data: {
        affiliateId: affiliate.id,
        amount: 1200,
        status: AffiliatePayoutStatus.PAID,
        processedAt: new Date(),
      },
    });
  }

  // ── Marketing campaigns ──
  const vipGroup = await prisma.customerGroup.findUnique({
    where: { name: 'VIP Customers' },
  });
  const campaigns = [
    {
      name: 'Ramadan Activewear Drop',
      type: CampaignType.EMAIL,
      status: CampaignStatus.SENT,
      subject: 'New Ramadan-ready activewear is here',
    },
    {
      name: 'VIP Early Access — Flash Sale',
      type: CampaignType.WHATSAPP,
      status: CampaignStatus.SCHEDULED,
      subject: null,
    },
  ];
  for (const c of campaigns) {
    const existing = await prisma.campaign.findFirst({
      where: { name: c.name },
    });
    if (!existing) {
      await prisma.campaign.create({
        data: {
          name: c.name,
          type: c.type,
          status: c.status,
          subject: c.subject ?? undefined,
          content: `${c.name} campaign content.`,
          targetGroupId: c.name.startsWith('VIP') ? vipGroup?.id : undefined,
          sentAt: c.status === CampaignStatus.SENT ? new Date() : undefined,
          scheduledAt:
            c.status === CampaignStatus.SCHEDULED
              ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
              : undefined,
          recipientCount: c.status === CampaignStatus.SENT ? 850 : 0,
          openCount: c.status === CampaignStatus.SENT ? 320 : 0,
          clickCount: c.status === CampaignStatus.SENT ? 96 : 0,
        },
      });
    }
  }

  logger.log(
    'Seeded user memberships, points transactions, an affiliate + payout, and marketing campaigns.',
  );
}
