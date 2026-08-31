import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderRepository } from './repositories/order.repository';
import { OrderPrintService } from './order-print.service';
import { OrderExportService } from './order-export.service';
import { NotificationsModule } from '../../../core/notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    OrderRepository,
    OrderPrintService,
    OrderExportService,
  ],
  exports: [OrderService, OrderRepository],
})
export class OrderCoreModule {}
