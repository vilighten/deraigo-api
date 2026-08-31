import { Module } from '@nestjs/common';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
import { OrderCoreModule } from '../order/order.module';
import { ReturnsModule } from '../returns/returns.module';
import { WalletModule } from '../../finance/wallet/wallet.module';
import { StoreCreditModule } from '../../finance/store-credit/store-credit.module';

@Module({
  imports: [OrderCoreModule, ReturnsModule, WalletModule, StoreCreditModule],
  controllers: [RefundsController],
  providers: [RefundsService],
  exports: [RefundsService],
})
export class RefundsModule {}
