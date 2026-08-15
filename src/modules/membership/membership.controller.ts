import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { MembershipService } from './membership.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { SubscribeDto } from './dto/subscribe.dto';
import { ListMembershipsQueryDto } from './dto/list-memberships-query.dto';

@ApiTags('Membership')
@Controller('membership')
export class MembershipController {
  constructor(private readonly membershipService: MembershipService) {}

  // ─── Plans (public + admin) ───────────────────────────────

  @Public()
  @Get('plans')
  findAllPlans() {
    return this.membershipService.findAllPlans(true);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('plans')
  createPlan(@Body() dto: CreatePlanDto) {
    return this.membershipService.createPlan(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('plans/:id')
  updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.membershipService.updatePlan(id, dto);
  }

  // ─── Member ───────────────────────────────────────────────

  @ApiBearerAuth('access-token')
  @Get('me')
  getMyMembership(@CurrentUser('sub') userId: string) {
    return this.membershipService.getMyMembership(userId);
  }

  @ApiBearerAuth('access-token')
  @Post('subscribe/:planId')
  subscribe(
    @CurrentUser('sub') userId: string,
    @Param('planId') planId: string,
    @Body() dto: SubscribeDto,
  ) {
    return this.membershipService.subscribe(userId, planId, dto);
  }

  // ─── Payments (admin manual reconcile for now) ────────────
  // TODO: gateway webhook → @Public() + signature verify

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('payments/:paymentId/confirm')
  confirmPayment(@Param('paymentId') paymentId: string) {
    return this.membershipService.confirmPayment(paymentId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('payments/:paymentId/fail')
  failPayment(
    @Param('paymentId') paymentId: string,
    @Body('reason') reason?: string,
  ) {
    return this.membershipService.failPayment(paymentId, reason);
  }

  // ─── Admin memberships ────────────────────────────────────

  // NEW — membership + its linked payment, so the admin UI can show
  // payment details and get a real paymentId before calling confirm/fail.
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('members/:id')
  findMembershipDetail(@Param('id') id: string) {
    return this.membershipService.findMembershipDetail(id);
  }

  // CHANGED: raw @Query() strings → validated ListMembershipsQueryDto
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('members')
  findAllMemberships(@Query() query: ListMembershipsQueryDto) {
    return this.membershipService.findAllMemberships(query);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch('members/:id/cancel')
  cancelMembership(@Param('id') id: string) {
    return this.membershipService.cancelMembership(id);
  }

  // ─── Public leaderboard ───────────────────────────────────

  @Public()
  @Get('leaderboard')
  getLeaderboard() {
    return this.membershipService.getLeaderboard();
  }
}
