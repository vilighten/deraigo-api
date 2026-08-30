import { Logger } from '@nestjs/common';
import * as argon2 from 'argon2';
import {
  PrismaClient,
  StoreCreditTransactionType,
  StoreCreditSource,
  WithdrawalStatus,
  GiftCardStatus,
  GiftCardTransactionType,
  PaymentPurpose,
  PaymentProvider,
  PaymentTransactionStatus,
} from '../../generated/prisma/client';

const logger = new Logger('seedFinanceExtra');

export async function seedFinanceExtra(prisma: PrismaClient): Promise<void> {
  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
    include: { wallet: true },
  });
  if (!customers.length) {
    logger.warn('No customers found — skipping finance-extra seed.');
    return;
  }

  // ── StoreCredit (from the return refund seeded in 11-cart-returns) ──
  const creditUser = customers[0];
  const existingCredit = await prisma.storeCredit.findFirst({
    where: { userId: creditUser.id },
  });
  if (!existingCredit) {
    const credit = await prisma.storeCredit.create({
      data: {
        userId: creditUser.id,
        balance: 2490,
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      },
    });
    await prisma.storeCreditTransaction.create({
      data: {
        storeCreditId: credit.id,
        type: StoreCreditTransactionType.ISSUED,
        source: StoreCreditSource.RETURN_REFUND,
        amount: 2490,
        note: 'Refund for returned Seamless Racerback Sports Bra',
      },
    });
  }

  // ── WithdrawalRequest (from wallet balance) ──
  const withdrawUser = customers[1] ?? customers[0];
  if (withdrawUser.wallet) {
    const existingWithdrawal = await prisma.withdrawalRequest.findFirst({
      where: { userId: withdrawUser.id },
    });
    if (!existingWithdrawal) {
      await prisma.withdrawalRequest.create({
        data: {
          userId: withdrawUser.id,
          walletId: withdrawUser.wallet.id,
          amount: 500,
          fee: 0,
          status: WithdrawalStatus.PENDING,
          // Dev/staging placeholder only — encrypt at the app layer for real data.
          accountTitle: `${withdrawUser.email.split('@')[0]}`,
          accountNumber: 'PK00MEZN0000000000000000',
          bankName: 'Meezan Bank',
        },
      });
    }
  }

  // ── GiftCard + GiftCardTransaction ──
  const giftCardCode = 'DRG-GIFT-5000';
  const existingGiftCard = await prisma.giftCard.findUnique({
    where: { code: giftCardCode },
  });
  const pinHash = await argon2.hash('4821', { type: argon2.argon2id });
  const giftCard =
    existingGiftCard ??
    (await prisma.giftCard.create({
      data: {
        code: giftCardCode,
        pinHash,
        initialValue: 5000,
        currentBalance: 3500,
        status: GiftCardStatus.ACTIVE,
        issuedToId: customers[2]?.id ?? customers[0].id,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    }));

  const existingGcTxn = await prisma.giftCardTransaction.findFirst({
    where: { giftCardId: giftCard.id },
  });
  if (!existingGcTxn) {
    await prisma.giftCardTransaction.create({
      data: {
        giftCardId: giftCard.id,
        type: GiftCardTransactionType.ISSUED,
        amount: 5000,
      },
    });
    await prisma.giftCardTransaction.create({
      data: {
        giftCardId: giftCard.id,
        type: GiftCardTransactionType.REDEEMED,
        amount: 1500,
      },
    });
  }

  // ── PaymentTransaction against the seeded demo orders ──
  const orders = await prisma.order.findMany({ take: 4 });
  for (const order of orders) {
    const existingTxn = await prisma.paymentTransaction.findFirst({
      where: { orderId: order.id },
    });
    if (existingTxn) continue;

    await prisma.paymentTransaction.create({
      data: {
        purpose: PaymentPurpose.ORDER,
        orderId: order.id,
        provider: PaymentProvider.COD,
        providerTxnId: `COD-${order.orderNumber}`,
        amount: order.total,
        currency: order.currency,
        status: PaymentTransactionStatus.PENDING,
      },
    });
  }

  logger.log(
    'Seeded store credit, a withdrawal request, a gift card with transactions, and payment transactions per order.',
  );
}
