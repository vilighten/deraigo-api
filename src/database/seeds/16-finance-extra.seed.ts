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
    logger.warn('No customers — skip.');
    return;
  }

  const creditUser = customers[0];
  if (
    !(await prisma.storeCredit.findFirst({ where: { userId: creditUser.id } }))
  ) {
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

  const withdrawUser = customers[1] ?? customers[0];
  if (
    withdrawUser.wallet &&
    !(await prisma.withdrawalRequest.findFirst({
      where: { userId: withdrawUser.id },
    }))
  ) {
    await prisma.withdrawalRequest.create({
      data: {
        userId: withdrawUser.id,
        walletId: withdrawUser.wallet.id,
        amount: 500,
        fee: 0,
        status: WithdrawalStatus.PENDING,
        accountTitle: withdrawUser.email.split('@')[0],
        accountNumber: 'PK00MEZN0000000000000000',
        bankName: 'Meezan Bank',
      },
    });
  }

  const giftCardCode = 'DRG-GIFT-5000';
  let giftCard = await prisma.giftCard.findUnique({
    where: { code: giftCardCode },
  });
  if (!giftCard) {
    giftCard = await prisma.giftCard.create({
      data: {
        code: giftCardCode,
        pinHash: await argon2.hash('4821', { type: argon2.argon2id }),
        initialValue: 5000,
        currentBalance: 3500,
        status: GiftCardStatus.ACTIVE,
        issuedToId: customers[2]?.id ?? customers[0].id,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });
  }

  if (
    !(await prisma.giftCardTransaction.findFirst({
      where: { giftCardId: giftCard.id },
    }))
  ) {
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

  for (const order of await prisma.order.findMany({ take: 4 })) {
    if (
      await prisma.paymentTransaction.findFirst({
        where: { orderId: order.id },
      })
    )
      continue;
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
    'Seeded store credit, withdrawal, gift card, payment transactions.',
  );
}
