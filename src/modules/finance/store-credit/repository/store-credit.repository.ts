import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import {
  PrismaService,
  OptimisticLockError,
} from '../../../../database/prisma/prisma.service';
import {
  StoreCredit,
  StoreCreditSource,
  StoreCreditTransactionType,
} from '../../../../generated/prisma/client';

const DEBIT_TYPES: StoreCreditTransactionType[] = ['REDEEMED', 'EXPIRED'];

@Injectable()
export class StoreCreditRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<StoreCredit | null> {
    return this.prisma.storeCredit.findFirst({ where: { userId } });
  }

  async createForUser(userId: string): Promise<StoreCredit> {
    return this.prisma.storeCredit.create({ data: { userId, balance: 0 } });
  }

  async findOrCreateForUser(userId: string): Promise<StoreCredit> {
    const existing = await this.findByUserId(userId);
    if (existing) return existing;
    return this.createForUser(userId);
  }

  async findTransactions(storeCreditId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.storeCreditTransaction.findMany({
        where: { storeCreditId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.storeCreditTransaction.count({ where: { storeCreditId } }),
    ]);
    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Same optimistic-lock + ledger-first pattern as WalletRepository —
   * every balance change is gated on `version` and always writes a
   * StoreCreditTransaction row in the same transaction.
   */
  async applyTransaction(params: {
    userId: string;
    type: StoreCreditTransactionType;
    source: StoreCreditSource;
    amount: number;
    note?: string;
    orderId?: string;
    expiresAt?: Date;
  }) {
    return this.prisma.withOptimisticRetry(
      async (tx) => {
        const storeCredit = await tx.storeCredit.upsert({
          where: {
            // StoreCredit has no @@unique([userId]) in schema, so upsert
            // needs a stable synthetic key — fall back to find-then-create.
            id: (
              await tx.storeCredit.findFirst({
                where: { userId: params.userId },
                select: { id: true },
              })
            )?.id ?? '__none__',
          },
          update: {},
          create: { userId: params.userId, balance: 0 },
        });

        const isDebit = DEBIT_TYPES.includes(params.type);
        const delta = isDebit ? -params.amount : params.amount;
        const newBalance = new Decimal(storeCredit.balance).plus(delta);

        if (isDebit && newBalance.isNegative()) {
          throw new BadRequestException('Insufficient store credit balance');
        }

        const result = await tx.storeCredit.updateMany({
          where: { id: storeCredit.id, version: storeCredit.version },
          data: {
            balance: newBalance.toNumber(),
            version: { increment: 1 },
            ...(params.expiresAt ? { expiresAt: params.expiresAt } : {}),
          },
        });

        if (result.count === 0) {
          throw new OptimisticLockError('StoreCredit');
        }

        const transaction = await tx.storeCreditTransaction.create({
          data: {
            storeCreditId: storeCredit.id,
            type: params.type,
            source: params.source,
            amount: params.amount,
            note: params.note,
            orderId: params.orderId,
          },
        });

        const updated = await tx.storeCredit.findUniqueOrThrow({
          where: { id: storeCredit.id },
        });

        return { storeCredit: updated, transaction };
      },
      { entity: 'StoreCredit' },
    );
  }

  findAllWithBalance(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    return Promise.all([
      this.prisma.storeCredit.findMany({
        where: { balance: { gt: 0 } },
        include: { user: { select: { id: true, email: true, username: true } } },
        orderBy: { balance: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.storeCredit.count({ where: { balance: { gt: 0 } } }),
    ]);
  }
}
