import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MembershipRepository } from './membership.repository';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@Injectable()
export class MembershipService {
  constructor(private readonly membershipRepository: MembershipRepository) {}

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

  async getMyMembership(userId: string) {
    return this.membershipRepository.findActiveMembershipForUser(userId);
  }

  async subscribe(userId: string, planId: string) {
    const plan = await this.membershipRepository.findPlanById(planId);
    if (!plan || !plan.isActive)
      throw new NotFoundException('Plan not found or inactive');

    const existing =
      await this.membershipRepository.findActiveMembershipForUser(userId);
    if (existing)
      throw new ConflictException('User already has an active membership');

    const memberId = await this.membershipRepository.generateMemberId();

    return this.membershipRepository.subscribe({
      userId,
      planId,
      durationDays: plan.durationDays,
      memberId,
    });
  }

  async findAllMemberships(filters: { status?: string; search?: string }) {
    return this.membershipRepository.findAllMemberships(filters as never);
  }

  async cancelMembership(id: string) {
    return this.membershipRepository.cancelMembership(id);
  }

  async getLeaderboard() {
    return this.membershipRepository.findLeaderboard();
  }
}
