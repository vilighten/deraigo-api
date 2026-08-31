import { Injectable, NotFoundException } from '@nestjs/common';
import { PaymentTransactionRepository } from './repository/payment-transaction.repository';

@Injectable()
export class PaymentTransactionService {
  constructor(private readonly repo: PaymentTransactionRepository) {}

  async findAll(
    filters: { provider?: string; status?: string; purpose?: string; orderId?: string },
    page?: number,
    limit?: number,
  ) {
    const [data, total] = await this.repo.findAll(filters, page, limit);
    return {
      data,
      meta: {
        page: page ?? 1,
        limit: limit ?? 20,
        total,
        totalPages: Math.ceil(total / (limit ?? 20)),
      },
    };
  }

  async findById(id: string) {
    const transaction = await this.repo.findById(id);
    if (!transaction) throw new NotFoundException('Payment transaction not found');
    return transaction;
  }
}
