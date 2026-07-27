import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  MembershipPlan,
  MembershipStatus,
  Prisma,
} from '../../generated/prisma/client';
import { BaseRepository } from '../../database/base.repository';

@Injectable()
export class MembershipRepository extends BaseRepository<
  MembershipPlan,
  Prisma.MembershipPlanDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.membershipPlan);
  }

  async findAllPlans(activeOnly = false) {
    return this.prisma.membershipPlan.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: { price: 'asc' },
    });
  }

  async findPlanById(id: string) {
    return this.prisma.membershipPlan.findUnique({ where: { id } });
  }

  async findActiveMembershipForUser(userId: string) {
    return this.prisma.userMembership.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { endDate: 'desc' },
    });
  }

  async generateMemberId(): Promise<string> {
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

  async subscribe(params: {
    userId: string;
    planId: string;
    durationDays: number;
    memberId: string;
  }) {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + params.durationDays);

    return this.prisma.userMembership.create({
      data: {
        userId: params.userId,
        planId: params.planId,
        memberId: params.memberId,
        status: 'ACTIVE',
        startDate,
        endDate,
      },
    });
  }

  async findAllMemberships(filters: {
    status?: MembershipStatus;
    search?: string;
  }) {
    return this.prisma.userMembership.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search
          ? {
              OR: [
                { memberId: { contains: filters.search, mode: 'insensitive' } },
                {
                  user: {
                    email: { contains: filters.search, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async cancelMembership(id: string) {
    return this.prisma.userMembership.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  async findLeaderboard(limit = 20) {
    return this.prisma.userMembership.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { rewardPoints: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            email: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }
}
