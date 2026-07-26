import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MembershipService } from './membership.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@ApiTags('Membership')
@Controller('membership')
export class MembershipController {
  constructor(private readonly membershipService: MembershipService) {}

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
  @Post('plans/:id')
  updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.membershipService.updatePlan(id, dto);
  }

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
  ) {
    return this.membershipService.subscribe(userId, planId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get()
  findAllMemberships(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.membershipService.findAllMemberships({ status, search });
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post(':id/cancel')
  cancelMembership(@Param('id') id: string) {
    return this.membershipService.cancelMembership(id);
  }

  @Get('leaderboard')
  getLeaderboard() {
    return this.membershipService.getLeaderboard();
  }
}
