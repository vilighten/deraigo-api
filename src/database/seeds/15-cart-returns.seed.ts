import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  ReturnStatus,
  RefundStatus,
  RefundMethod,
} from '../../generated/prisma/client';

const logger = new Logger('seedCartAndReturns');

export async function seedCartAndReturns(prisma: PrismaClient): Promise<void> {
  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
  });
  const products = await prisma.product.findMany({
    include: { variants: true },
    take: 10,
  });
  if (!customers.length || !products.length) {
    logger.warn('No customers/products found — skipping cart/returns seed.');
    return;
  }

  // ── Active Bag with items for the first customer ──
  const cartUser = customers[0];
  const existingBag = await prisma.bag.findUnique({
    where: { userId: cartUser.id },
  });
  if (!existingBag) {
    const bagProducts = products.slice(1, 3);
    const items = bagProducts.map((p) => {
      const variant = p.variants[0];
      const price = Number(variant?.price ?? p.price);
      return {
        productId: p.id,
        variantId: variant?.id,
        name: p.name,
        image: p.thumbnail,
        sku: variant?.sku ?? p.sku,
        quantity: 1,
        sizeId: variant?.sizeId,
        colorId: variant?.colorId,
        sizeName: variant?.sizeName,
        colorName: variant?.colorName,
        price,
        subtotal: price,
      };
    });
    const subtotal = items.reduce((sum, i) => sum + Number(i.subtotal), 0);

    await prisma.bag.create({
      data: {
        userId: cartUser.id,
        subtotal,
        totalItems: items.length,
        items: { create: items },
      },
    });
  }

  // ── AbandonedBag snapshot (guest checkout that never converted) ──
  const existingAbandoned = await prisma.abandonedBag.findFirst({
    where: { sessionId: 'guest-sess-dev-0001' },
  });
  if (!existingAbandoned) {
    const abandonedProduct = products[4] ?? products[0];
    await prisma.abandonedBag.create({
      data: {
        sessionId: 'guest-sess-dev-0001',
        items: [
          {
            productId: abandonedProduct.id,
            name: abandonedProduct.name,
            quantity: 1,
            price: Number(abandonedProduct.price),
          },
        ],
      },
    });
  }

  // ── ReturnRequest + ReturnItem + OrderRefund on the first customer's order ──
  const orderWithItems = await prisma.order.findFirst({
    where: { userId: cartUser.id },
    include: { items: true },
  });

  if (orderWithItems && orderWithItems.items.length) {
    const existingReturn = await prisma.returnRequest.findFirst({
      where: { orderId: orderWithItems.id },
    });
    if (!existingReturn) {
      const orderItem = orderWithItems.items[0];

      const returnRequest = await prisma.returnRequest.create({
        data: {
          orderId: orderWithItems.id,
          userId: cartUser.id,
          status: ReturnStatus.REFUNDED,
          reason: 'Wrong size ordered',
          reviewedAt: new Date(),
          items: {
            create: {
              orderItemId: orderItem.id,
              quantity: orderItem.quantity,
              reason: 'Runs small',
              restocked: true,
            },
          },
        },
      });

      await prisma.orderRefund.create({
        data: {
          orderId: orderWithItems.id,
          returnRequestId: returnRequest.id,
          amount: Number(orderItem.subtotal ?? orderItem.price),
          reason: 'Approved size-related return',
          status: RefundStatus.PROCESSED,
          refundMethod: RefundMethod.WALLET_CREDIT,
          processedAt: new Date(),
        },
      });
    }

    // ── CouponUsage: redeem WELCOME10 against this order ──
    const coupon = await prisma.coupon.findUnique({
      where: { code: 'WELCOME10' },
    });
    if (coupon) {
      const existingUsage = await prisma.couponUsage.findFirst({
        where: { couponId: coupon.id, orderId: orderWithItems.id },
      });
      if (!existingUsage) {
        await prisma.couponUsage.create({
          data: {
            couponId: coupon.id,
            userId: cartUser.id,
            orderId: orderWithItems.id,
            discountAmount: Math.round(Number(orderWithItems.subtotal) * 0.1),
          },
        });
        await prisma.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
    }
  }

  logger.log(
    'Seeded a live bag, an abandoned bag, a return request with refund, and a coupon redemption.',
  );
}
