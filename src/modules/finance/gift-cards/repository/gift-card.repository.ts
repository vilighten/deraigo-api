import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import {
  PrismaService,
  OptimisticLockError,
} from '../../../../database/prisma/prisma.service';
import { GiftCard } from '../../../../generated/prisma/client';

function randomCode(): string {
  // 4 groups of 4 alphanumeric chars, e.g. AB12-CD34-EF56-GH78
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I ambiguity
  const group = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${group()}-${group()}-${group()}-${group()}`;
}

@Injectable()
export class GiftCardRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByCode(code: string): Promise<GiftCard | null> {
    return this.prisma.giftCard.findUnique({ where: { code } });
  }

  findById(id: string) {
    return this.prisma.giftCard.findUnique({
      where: { id },
      include: { transactions: { orderBy: { createdAt: 'desc' } } },
    });
  }

  findAll(filters: { status?: string; issuedToId?: string }) {
    return this.prisma.giftCard.findMany({
      where: {
        ...(filters.status ? { status: filters.status as never } : {}),
        ...(filters.issuedToId ? { issuedToId: filters.issuedToId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { issuedTo: { select: { id: true, email: true, username: true } } },
    });
  }

  async generateUniqueCode(): Promise<string> {
    let code: string;
    let exists = true;
    do {
      code = randomCode();
      exists = !!(await this.findByCode(code));
    } while (exists);
    return code;
  }

  async create(data: {
    code: string;
    pinHash?: string;
    initialValue: number;
    issuedToId?: string;
    expiresAt?: Date;
  }) {
    const created = await this.prisma.giftCard.create({
      data: {
        code: data.code,
        pinHash: data.pinHash,
        initialValue: data.initialValue,
        currentBalance: data.initialValue,
        issuedToId: data.issuedToId,
        expiresAt: data.expiresAt,
      },
    });

    await this.prisma.giftCardTransaction.create({
      data: {
        giftCardId: created.id,
        type: 'ISSUED',
        amount: data.initialValue,
      },
    });

    return created;
  }

  /**
   * Same optimistic-lock pattern as Wallet/StoreCredit. Validity checks
   * (expiry, disabled, sufficient balance) happen inside the transaction
   * against a freshly-read row, not the row the caller may have read
   * moments earlier.
   */
  async redeem(giftCardId: string, amount: number, orderId?: string) {
    return this.prisma.withOptimisticRetry(
      async (tx) => {
        const card = await tx.giftCard.findUniqueOrThrow({
          where: { id: giftCardId },
        });

        if (card.status !== 'ACTIVE') {
          throw new BadRequestException(`Gift card is ${card.status.toLowerCase()}`);
        }
        if (card.expiresAt && card.expiresAt < new Date()) {
          throw new BadRequestException('Gift card has expired');
        }

        const newBalance = new Decimal(card.currentBalance).minus(amount);
        if (newBalance.isNegative()) {
          throw new BadRequestException('Insufficient gift card balance');
        }

        const result = await tx.giftCard.updateMany({
          where: { id: card.id, version: card.version },
          data: {
            currentBalance: newBalance.toNumber(),
            status: newBalance.isZero() ? 'REDEEMED' : card.status,
            version: { increment: 1 },
          },
        });
        if (result.count === 0) {
          throw new OptimisticLockError('GiftCard');
        }

        await tx.giftCardTransaction.create({
          data: {
            giftCardId: card.id,
            type: 'REDEEMED',
            amount,
            orderId,
          },
        });

        return tx.giftCard.findUniqueOrThrow({ where: { id: card.id } });
      },
      { entity: 'GiftCard' },
    );
  }

  async setStatus(id: string, status: 'ACTIVE' | 'DISABLED') {
    return this.prisma.giftCard.update({ where: { id }, data: { status } });
  }
}
