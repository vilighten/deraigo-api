import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderRepository } from './repositories/order.repository';
import { NotificationsModule } from '../../core/notifications/notifications.module';
import { OrderPrintService } from './order-print.service';
import { OrderExportService } from './order-export.service';
import { ReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { ReturnsRepository } from './repositories/returns.repository';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
import { WalletModule } from '../finance/wallet/wallet.module';
import { StoreCreditModule } from '../finance/store-credit/store-credit.module';

@Module({
  imports: [NotificationsModule, WalletModule, StoreCreditModule],
  controllers: [OrderController, ReturnsController, RefundsController],
  providers: [
    OrderService,
    OrderRepository,
    OrderPrintService,
    OrderExportService,
    ReturnsService,
    ReturnsRepository,
    RefundsService,
  ],
  exports: [OrderService, OrderRepository, ReturnsService],
})
export class OrderModule {}
