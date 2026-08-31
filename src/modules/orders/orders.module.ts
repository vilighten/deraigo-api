import { Module } from '@nestjs/common';
import { OrderCoreModule } from './order/order.module';
import { ReturnsModule } from './returns/returns.module';
import { RefundsModule } from './refunds/refunds.module';

/**
 * Aggregator — AppModule only imports OrderModule.
 */
@Module({
  imports: [OrderCoreModule, ReturnsModule, RefundsModule],
  exports: [OrderCoreModule, ReturnsModule, RefundsModule],
})
export class OrdersModule {}
