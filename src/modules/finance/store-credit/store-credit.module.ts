import { Module } from '@nestjs/common';
import { StoreCreditController } from './store-credit.controller';
import { StoreCreditService } from './store-credit.service';
import { StoreCreditRepository } from './repository/store-credit.repository';
import { NotificationsModule } from '../../../core/notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [StoreCreditController],
  providers: [StoreCreditService, StoreCreditRepository],
  exports: [StoreCreditService, StoreCreditRepository],
})
export class StoreCreditModule {}
