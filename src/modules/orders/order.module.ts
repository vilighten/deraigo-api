import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderRepository } from './repositories/order.repository';
import { NotificationsModule } from '../../core/notifications/notifications.module';
import { OrderPrintService } from './services/order-print.service';
import { OrderExportService } from './services/order-export.service';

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
export class OrderModule {}
