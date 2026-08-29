import { Module } from '@nestjs/common';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
import { WalletModule } from '../../finance/wallet.module';

@Module({
  imports: [WalletModule],
  controllers: [RefundsController],
  providers: [RefundsService],
})
export class RefundsModule {}
