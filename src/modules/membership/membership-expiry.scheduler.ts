import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MembershipRepository } from './membership.repository';

// Requires @nestjs/schedule installed + ScheduleModule.forRoot() imported
// once in AppModule. Without ScheduleModule.forRoot() this @Cron simply
// never registers — no error, it just silently does nothing.
@Injectable()
export class MembershipExpiryScheduler {
  private readonly logger = new Logger(MembershipExpiryScheduler.name);

  constructor(private readonly membershipRepository: MembershipRepository) {}

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async handleExpiry(): Promise<void> {
    const count = await this.membershipRepository.expireOverdueMemberships();
    if (count > 0) {
      this.logger.log(`Expired ${count} membership(s) past their endDate.`);
    }
  }
}
