import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  MembershipPlan,
  MembershipStatus,
  PaymentProvider,
  PaymentPurpose,
  PaymentTransactionStatus,
  Prisma,
} from '../../generated/prisma/client';
import { BaseRepository } from '../../database/repository/base.repository';

@Injectable()
export class MembershipRepository extends BaseRepository<
  MembershipPlan,
  Prisma.MembershipPlanDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.membershipPlan);
  }

  // ---------- Plans ----------

  async findAllPlans(activeOnly = false) {
    return this.prisma.membershipPlan.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: { price: 'asc' },
    });
  }

  async findPlanById(id: string) {
    return this.prisma.membershipPlan.findUnique({ where: { id } });
  }

  // ---------- Membership lookups ----------

  async findCurrentMembershipForUser(userId: string) {
    return this.prisma.userMembership.findFirst({
      where: {
        userId,
        status: { in: [MembershipStatus.ACTIVE, MembershipStatus.PENDING] },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---------- Subscribe (single entry point) ----------

  async subscribe(params: {
    userId: string;
    planId: string;
    provider?: PaymentProvider;
  }) {
    const plan = await this.findPlanById(params.planId);
    if (!plan || !plan.isActive) {
      throw new NotFoundException('Membership plan not found or inactive');
    }

    const existing = await this.findCurrentMembershipForUser(params.userId);
    // FIXED: was `existing?.status === MembershipStatus.ACTIVE` only — a
    // PENDING membership fell through and let the user spam-subscribe
    // again, creating duplicate PENDING memberships + PaymentTransactions.
    if (existing) {
      throw new ConflictException(
        existing.status === MembershipStatus.PENDING
          ? 'A membership payment is already pending for this account'
          : 'User already has an active membership',
      );
    }

    const memberId = await this.generateMemberId();
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.durationDays);

    // Free plan → ACTIVE immediately
    if (Number(plan.price) <= 0) {
      const membership = await this.prisma.userMembership.create({
        data: {
          userId: params.userId,
          planId: plan.id,
          memberId,
          status: MembershipStatus.ACTIVE,
          startDate,
          endDate,
        },
        include: { plan: true },
      });
      return { membership, payment: null };
    }

    // Paid plan → PENDING + payment
    return this.prisma.executeInTransaction(async (tx) => {
      const membership = await tx.userMembership.create({
        data: {
          userId: params.userId,
          planId: plan.id,
          memberId,
          status: MembershipStatus.PENDING,
          startDate,
          endDate,
        },
        include: { plan: true },
      });

      const payment = await tx.paymentTransaction.create({
        data: {
          purpose: PaymentPurpose.MEMBERSHIP,
          referenceId: membership.id,
          provider: params.provider ?? PaymentProvider.MANUAL,
          amount: plan.price,
          status: PaymentTransactionStatus.PENDING,
        },
      });

      return { membership, payment };
    });
  }

  // ---------- Payment lifecycle ----------

  async activateMembershipPayment(paymentId: string) {
    const payment = await this.prisma.paymentTransaction.findUnique({
      where: { id: paymentId },
    });

    if (
      !payment ||
      payment.purpose !== PaymentPurpose.MEMBERSHIP ||
      !payment.referenceId
    ) {
      return null;
    }

    const membership = await this.prisma.userMembership.findUnique({
      where: { id: payment.referenceId },
    });
    if (!membership) return null;

    const plan = await this.prisma.membershipPlan.findUnique({
      where: { id: membership.planId },
    });

    // Validity starts from activation time (not from PENDING create time)
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + (plan?.durationDays ?? 30));

    return this.prisma.executeInTransaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { id: paymentId },
        data: {
          status: PaymentTransactionStatus.SUCCESS,
          paidAt: new Date(),
        },
      });

      return tx.userMembership.update({
        where: { id: membership.id },
        data: {
          status: MembershipStatus.ACTIVE,
          startDate,
          endDate,
        },
        include: { plan: true },
      });
    });
  }

  async failMembershipPayment(paymentId: string, reason?: string) {
    const payment = await this.prisma.paymentTransaction.findUnique({
      where: { id: paymentId },
    });

    if (
      !payment ||
      payment.purpose !== PaymentPurpose.MEMBERSHIP ||
      !payment.referenceId
    ) {
      return null;
    }

    return this.prisma.executeInTransaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { id: paymentId },
        data: {
          status: PaymentTransactionStatus.FAILED,
          failureReason: reason,
        },
      });

      return tx.userMembership.update({
        where: { id: payment.referenceId! },
        data: { status: MembershipStatus.CANCELLED },
      });
    });
  }

  // ---------- Admin ----------

  // NEW — membership + its linked payment (loose reference, manual lookup
  // since it's not a Prisma relation). This is what gives the frontend a
  // real paymentId to act on instead of guessing.
  async findMembershipDetail(id: string) {
    const membership = await this.prisma.userMembership.findUnique({
      where: { id },
      include: {
        plan: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            profile: {
              select: { firstName: true, lastName: true, avatarUrl: true },
            },
          },
        },
      },
    });
    if (!membership) return null;

    const payment = await this.prisma.paymentTransaction.findFirst({
      where: { purpose: PaymentPurpose.MEMBERSHIP, referenceId: id },
      orderBy: { createdAt: 'desc' },
    });

    return { ...membership, payment };
  }

  // CHANGED: added pagination (page/limit) — this was an unbounded
  // findMany, fine at 50 rows, a real problem at 5,000.
  async findAllMemberships(filters: {
    status?: MembershipStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserMembershipWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              {
                memberId: { contains: filters.search, mode: 'insensitive' },
              },
              {
                user: {
                  email: { contains: filters.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.userMembership.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          plan: true,
          user: {
            select: {
              id: true,
              email: true,
              username: true,
              profile: {
                select: { firstName: true, lastName: true, avatarUrl: true },
              },
            },
          },
        },
      }),
      this.prisma.userMembership.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async cancelMembership(id: string) {
    return this.prisma.userMembership.update({
      where: { id },
      data: { status: MembershipStatus.CANCELLED },
    });
  }

  async findLeaderboard(limit = 20) {
    return this.prisma.userMembership.findMany({
      where: { status: MembershipStatus.ACTIVE },
      orderBy: { rewardPoints: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            email: true,
            profile: {
              select: { firstName: true, lastName: true, avatarUrl: true },
            },
          },
        },
      },
    });
  }

  // NEW — nothing was ever transitioning ACTIVE → EXPIRED when endDate
  // passed. MembershipStatus.EXPIRED existed in the schema but was never
  // actually set anywhere. Wired to a daily cron below.
  async expireOverdueMemberships(): Promise<number> {
    const result = await this.prisma.userMembership.updateMany({
      where: { status: MembershipStatus.ACTIVE, endDate: { lt: new Date() } },
      data: { status: MembershipStatus.EXPIRED },
    });
    return result.count;
  }

  // ---------- Private ----------

  private async generateMemberId(): Promise<string> {
    let memberId: string;
    let exists = true;

    do {
      const random = Math.floor(100000 + Math.random() * 900000);
      memberId = `MEM-${random}`;
      exists = !!(await this.prisma.userMembership.findUnique({
        where: { memberId },
      }));
    } while (exists);

    return memberId;
  }
}
