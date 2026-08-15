import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentProvider } from '../../generated/prisma/client';
import { MembershipRepository } from './membership.repository';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { SubscribeDto } from './dto/subscribe.dto';
import { ListMembershipsQueryDto } from './dto/list-memberships-query.dto';

@Injectable()
export class MembershipService {
  constructor(private readonly membershipRepository: MembershipRepository) {}

  // ---------- Plans ----------

  async findAllPlans(activeOnly = false) {
    return this.membershipRepository.findAllPlans(activeOnly);
  }

  async createPlan(dto: CreatePlanDto) {
    return this.membershipRepository.create({
      name: dto.name,
      description: dto.description,
      price: dto.price,
      durationDays: dto.durationDays,
      features: dto.features,
      isActive: dto.isActive ?? true,
    });
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    const plan = await this.membershipRepository.findPlanById(id);
    if (!plan) throw new NotFoundException('Plan not found');

    return this.membershipRepository.update(id, { ...dto });
  }

  // ---------- Member ----------

  async getMyMembership(userId: string) {
    return this.membershipRepository.findCurrentMembershipForUser(userId);
  }

  /**
   * Free plan  → ACTIVE immediately
   * Paid plan  → PENDING + PaymentTransaction (never activates here)
   */
  // CHANGED: removed the try/catch that string-matched err.message to
  // re-throw the *same* exception types the repository already throws
  // directly (ConflictException/NotFoundException are real Nest
  // HttpExceptions — Nest handles them correctly on their own, nothing to
  // translate). Dead code removed.
  async subscribe(userId: string, planId: string, dto: SubscribeDto) {
    const plan = await this.membershipRepository.findPlanById(planId);
    if (!plan || !plan.isActive) {
      throw new NotFoundException('Plan not found or inactive');
    }

    if (Number(plan.price) > 0 && !dto.provider) {
      throw new BadRequestException('provider is required for a paid plan');
    }

    const result = await this.membershipRepository.subscribe({
      userId,
      planId,
      provider: dto.provider as PaymentProvider | undefined,
    });

    return result.payment
      ? {
          membership: result.membership,
          payment: result.payment,
          requiresPayment: true as const,
        }
      : { membership: result.membership, requiresPayment: false as const };
  }

  /**
   * Gateway webhook (TODO) or admin manual reconcile on success
   */
  async confirmPayment(paymentId: string) {
    const result =
      await this.membershipRepository.activateMembershipPayment(paymentId);
    if (!result) {
      throw new NotFoundException('Payment or membership not found');
    }
    return result;
  }

  async failPayment(paymentId: string, reason?: string) {
    const result = await this.membershipRepository.failMembershipPayment(
      paymentId,
      reason,
    );
    if (!result) {
      throw new NotFoundException('Payment or membership not found');
    }
    return result;
  }

  // ---------- Admin ----------

  // NEW
  async findMembershipDetail(id: string) {
    const result = await this.membershipRepository.findMembershipDetail(id);
    if (!result) throw new NotFoundException('Membership not found');
    return result;
  }

  // CHANGED: takes the validated DTO directly now, no more manual enum check
  async findAllMemberships(query: ListMembershipsQueryDto) {
    return this.membershipRepository.findAllMemberships(query);
  }

  async cancelMembership(id: string) {
    return this.membershipRepository.cancelMembership(id);
  }

  async getLeaderboard() {
    return this.membershipRepository.findLeaderboard();
  }
}
