import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  Wallet,
  WalletTransactionSource,
  WalletTransactionType,
} from '../../generated/prisma/client';

@Injectable()
export class WalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<Wallet | null> {
    return this.prisma.wallet.findUnique({ where: { userId } });
  }

  async createForUser(userId: string): Promise<Wallet> {
    return this.prisma.wallet.create({ data: { userId } });
  }

  async findOrCreateForUser(userId: string): Promise<Wallet> {
    const existing = await this.findByUserId(userId);
    if (existing) return existing;
    return this.createForUser(userId);
  }

  async findTransactions(walletId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.walletTransaction.findMany({
        where: { walletId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.walletTransaction.count({ where: { walletId } }),
    ]);
    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Atomically credits/debits a wallet and logs the transaction - both
   * writes happen in one DB transaction so balance and history never
   * drift apart, even under concurrent requests.
   */
  async applyTransaction(params: {
    userId: string;
    type: WalletTransactionType;
    source: WalletTransactionSource;
    amount: number;
    note?: string;
  }) {
    return this.prisma.executeInTransaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId: params.userId },
        update: {},
        create: { userId: params.userId },
      });

      const delta = params.type === 'CREDIT' ? params.amount : -params.amount;

      if (params.type === 'DEBIT' && Number(wallet.balance) + delta < 0) {
        throw new Error('Insufficient wallet balance');
      }

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: delta } },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: params.type,
          source: params.source,
          amount: params.amount,
          note: params.note,
        },
      });

      return { wallet: updatedWallet, transaction };
    });
  }
}
