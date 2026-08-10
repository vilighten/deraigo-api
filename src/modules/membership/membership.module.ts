import { Module } from '@nestjs/common';
import { MembershipController } from './membership.controller';
import { MembershipService } from './membership.service';
import { MembershipRepository } from './membership.repository';
import { MembershipExpiryScheduler } from './membership-expiry.scheduler';

@Module({
  controllers: [MembershipController],
  providers: [
    MembershipService,
    MembershipRepository,
    MembershipExpiryScheduler,
  ],
  exports: [MembershipService, MembershipRepository],
})
export class MembershipModule {}
