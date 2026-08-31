import { Module } from '@nestjs/common';
import { PaymentTransactionController } from './payment-transaction.controller';
import { PaymentTransactionService } from './payment-transaction.service';
import { PaymentTransactionRepository } from './repository/payment-transaction.repository';

@Module({
  controllers: [PaymentTransactionController],
  providers: [PaymentTransactionService, PaymentTransactionRepository],
  exports: [PaymentTransactionService, PaymentTransactionRepository],
})
export class PaymentTransactionModule {}
