import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import {
  PrismaService,
  OptimisticLockError,
} from '../../../../database/prisma/prisma.service';
import {
  Wallet,
  WalletTransactionSource,
  WalletTransactionType,
} from '../../../../generated/prisma/client';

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
   * Atomically credits/debits a wallet and logs the transaction.
   * Uses optimistic locking (architecture rule #2): the balance UPDATE is
   * gated on `version` matching what was read; on a concurrent-write miss
   * it throws OptimisticLockError and the whole operation is retried
   * (withOptimisticRetry), never silently overwriting a concurrent change.
   */
  async applyTransaction(params: {
    userId: string;
    type: WalletTransactionType;
    source: WalletTransactionSource;
    amount: number;
    note?: string;
  }) {
    return this.prisma.withOptimisticRetry(
      async (tx) => {
        const wallet = await tx.wallet.upsert({
          where: { userId: params.userId },
          update: {},
          create: { userId: params.userId },
        });

        const delta = params.type === 'CREDIT' ? params.amount : -params.amount;
        const newBalance = new Decimal(wallet.balance).plus(delta);

        if (params.type === 'DEBIT' && newBalance.isNegative()) {
          throw new BadRequestException('Insufficient wallet balance');
        }

        const result = await tx.wallet.updateMany({
          where: { id: wallet.id, version: wallet.version },
          data: { balance: newBalance.toNumber(), version: { increment: 1 } },
        });

        if (result.count === 0) {
          throw new OptimisticLockError('Wallet');
        }

        const transaction = await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: params.type,
            source: params.source,
            amount: params.amount,
            note: params.note,
          },
        });

        const updatedWallet = await tx.wallet.findUniqueOrThrow({
          where: { id: wallet.id },
        });

        return { wallet: updatedWallet, transaction };
      },
      { entity: 'Wallet' },
    );
  }

  /**
   * Debit for a withdrawal + create the WithdrawalRequest row in the same
   * transaction (ledger-first, rule #3) with the same optimistic-lock
   * protection as applyTransaction. `accountTitle`/`accountNumber` must
   * already be encrypted by the caller — this method never sees plaintext.
   */
  async debitForWithdrawal(params: {
    userId: string;
    amount: number;
    fee: number;
    accountTitleEncrypted?: string;
    accountNumberEncrypted?: string;
    bankName?: string;
  }) {
    return this.prisma.withOptimisticRetry(
      async (tx) => {
        const wallet = await tx.wallet.findUnique({
          where: { userId: params.userId },
        });
        if (!wallet) throw new BadRequestException('Wallet not found');

        const newBalance = new Decimal(wallet.balance).minus(params.amount);
        if (newBalance.isNegative()) {
          throw new BadRequestException('Insufficient wallet balance');
        }

        const result = await tx.wallet.updateMany({
          where: { id: wallet.id, version: wallet.version },
          data: { balance: newBalance.toNumber(), version: { increment: 1 } },
        });
        if (result.count === 0) {
          throw new OptimisticLockError('Wallet');
        }

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'DEBIT',
            source: 'WITHDRAWAL',
            amount: params.amount,
            note: 'Withdrawal request submitted',
          },
        });

        return tx.withdrawalRequest.create({
          data: {
            userId: params.userId,
            walletId: wallet.id,
            amount: params.amount,
            fee: params.fee,
            accountTitle: params.accountTitleEncrypted,
            accountNumber: params.accountNumberEncrypted,
            bankName: params.bankName,
          },
        });
      },
      { entity: 'Wallet' },
    );
  }
}
