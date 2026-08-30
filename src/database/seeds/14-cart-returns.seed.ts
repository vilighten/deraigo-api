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
    logger.warn('No customers/products — skip.');
    return;
  }

  const cartUser = customers[0];
  if (!(await prisma.bag.findUnique({ where: { userId: cartUser.id } }))) {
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
    const subtotal = items.reduce((s, i) => s + Number(i.subtotal), 0);
    await prisma.bag.create({
      data: {
        userId: cartUser.id,
        subtotal,
        totalItems: items.length,
        items: { create: items },
      },
    });
  }

  if (
    !(await prisma.abandonedBag.findFirst({
      where: { sessionId: 'guest-sess-dev-0001' },
    }))
  ) {
    const p = products[4] ?? products[0];
    await prisma.abandonedBag.create({
      data: {
        sessionId: 'guest-sess-dev-0001',
        items: [
          {
            productId: p.id,
            name: p.name,
            quantity: 1,
            price: Number(p.price),
          },
        ],
      },
    });
  }

  const orderWithItems = await prisma.order.findFirst({
    where: { userId: cartUser.id },
    include: { items: true },
  });

  if (orderWithItems?.items.length) {
    if (
      !(await prisma.returnRequest.findFirst({
        where: { orderId: orderWithItems.id },
      }))
    ) {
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

    const coupon = await prisma.coupon.findUnique({
      where: { code: 'WELCOME10' },
    });
    if (
      coupon &&
      !(await prisma.couponUsage.findFirst({
        where: { couponId: coupon.id, orderId: orderWithItems.id },
      }))
    ) {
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

  logger.log('Seeded bag, abandoned bag, return, refund, coupon usage.');
}
