import { Module } from '@nestjs/common';
import { ReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { ReturnsRepository } from './repositories/returns.repository';
import { OrderCoreModule } from '../order/order.module';
import { NotificationsModule } from '../../../core/notifications/notifications.module';

@Module({
  imports: [OrderCoreModule, NotificationsModule],
  controllers: [ReturnsController],
  providers: [ReturnsService, ReturnsRepository],
  exports: [ReturnsService, ReturnsRepository],
})
export class ReturnsModule {}
