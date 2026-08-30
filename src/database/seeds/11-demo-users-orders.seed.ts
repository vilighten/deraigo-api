import { Logger } from '@nestjs/common';
import * as argon2 from 'argon2';
import {
  PrismaClient,
  UserStatus,
  AddressType,
  CheckoutType,
  PaymentMethod,
  PaymentStatus,
  ShippingStatus,
  OrderTimelineStatus,
  InvoiceStatus,
  WalletTransactionType,
  WalletTransactionSource,
  SupportTicketStatus,
  SupportTicketPriority,
} from '../../generated/prisma/client';
import { DEMO_CUSTOMERS, DEMO_PASSWORD } from './data/demo-users';

const logger = new Logger('seedDemoUsersOrders');

export async function seedDemoUsersAndOrders(
  prisma: PrismaClient,
): Promise<void> {
  const passwordHash = await argon2.hash(DEMO_PASSWORD, {
    type: argon2.argon2id,
  });
  const products = await prisma.product.findMany({
    include: { variants: true },
    take: 10,
  });
  if (!products.length) {
    logger.warn('No products — run seedProducts first. Skipping.');
    return;
  }

  for (const def of DEMO_CUSTOMERS) {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: def.email },
          { phone: def.phone },
          { username: def.username },
        ],
      },
    });
    if (existingUser) {
      logger.log(`Skipping ${def.email} — already exists.`);
      continue;
    }

    const city = await prisma.city.findFirst({ where: { name: def.city } });
    const state = await prisma.state.findFirst({
      where: { name: def.stateName },
    });

    const user = await prisma.user.create({
      data: {
        email: def.email,
        username: def.username,
        phone: def.phone,
        password: passwordHash,
        type: 'CUSTOMER',
        status: UserStatus.ACTIVE,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        referralCode: `${def.username.toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`,
        profile: {
          create: {
            firstName: def.firstName,
            lastName: def.lastName,
            gender: def.gender,
            stateId: state?.id,
            cityId: city?.id,
            timezone: 'Asia/Karachi',
            language: 'en',
          },
        },
        addresses: {
          create: {
            label: 'Home',
            type: AddressType.HOME,
            fullName: `${def.firstName} ${def.lastName}`,
            phone: def.phone,
            line1: `House ${Math.floor(Math.random() * 200 + 1)}, Street ${Math.floor(Math.random() * 40 + 1)}`,
            postalCode: `${Math.floor(Math.random() * 90000 + 10000)}`,
            isDefault: true,
            stateId: state?.id,
            cityId: city?.id,
          },
        },
        wallet: { create: { balance: 0 } },
        notificationPreference: { create: {} },
        userPreference: { create: { currency: 'PKR', locale: 'en-PK' } },
      },
      include: { addresses: true, wallet: true },
    });

    for (const p of shuffle(products).slice(0, 2)) {
      await prisma.wishlist
        .create({ data: { userId: user.id, productId: p.id } })
        .catch(() => undefined);
    }

    const reviewProduct = pick(products);
    await prisma.review
      .create({
        data: {
          userId: user.id,
          productId: reviewProduct.id,
          rating: Math.floor(Math.random() * 2) + 4,
          comment:
            'Great fit and quality — exactly as pictured. Fast delivery too!',
          approved: true,
        },
      })
      .catch(() => undefined);

    await prisma.walletTransaction.create({
      data: {
        walletId: user.wallet!.id,
        type: WalletTransactionType.CREDIT,
        source: WalletTransactionSource.REFERRAL_BONUS,
        amount: 500,
        note: 'Welcome referral bonus',
      },
    });
    await prisma.wallet.update({
      where: { id: user.wallet!.id },
      data: { balance: 500, version: { increment: 1 } },
    });

    const orderProduct = pick(products);
    const variant = orderProduct.variants[0];
    const quantity = 1;
    const unitPrice = Number(variant?.price ?? orderProduct.price);
    const subtotal = unitPrice * quantity;
    const shippingCost = 200;
    const total = subtotal + shippingCost;
    const address = user.addresses[0];
    const orderNumber = `DRG-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 90 + 10)}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: user.id,
        channelKey: 'store',
        checkoutType: CheckoutType.MEMBER,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        shippingStatus: ShippingStatus.PROCESSING,
        currency: 'PKR',
        subtotal,
        shipping: shippingCost,
        tax: 0,
        discount: 0,
        total,

        // Required customer snapshot fields (schema)
        customerFirstName: def.firstName,
        customerPhone: def.phone,
        customerAddress: address.line1,

        // Optional but useful if columns exist
        // customerLastName: def.lastName,
        // customerEmail: def.email,
        // customerCity: def.city,
        // customerCountry: 'Pakistan',

        items: {
          create: {
            productId: orderProduct.id,
            variantId: variant?.id,
            name: orderProduct.name,
            sku: variant?.sku ?? orderProduct.sku ?? undefined,
            size: variant?.sizeName,
            color: variant?.colorName,
            quantity,
            price: unitPrice,
            subtotal,
          },
        },
        timeline: {
          create: {
            status: OrderTimelineStatus.PENDING,
            note: 'Order placed',
          },
        },
      },
    });

    await prisma.invoice.create({
      data: {
        orderId: order.id,
        invoiceNumber: `INV-${order.orderNumber}`,
        status: InvoiceStatus.ISSUED,
        customerName: `${def.firstName} ${def.lastName}`,
        customerEmail: def.email,
        customerPhone: def.phone,
        customerAddress: address.line1,
        customerCity: def.city,
        customerCountry: 'Pakistan',
        subtotal,
        shipping: shippingCost,
        taxPercentage: 0,
        taxAmount: 0,
        total,
        amountDue: total,
      },
    });
  }

  const firstCustomer = await prisma.user.findFirst({
    where: { email: DEMO_CUSTOMERS[0].email },
  });
  const staff = await prisma.user.findFirst({ where: { isSuperAdmin: true } });
  if (firstCustomer) {
    const existingTicket = await prisma.supportTicket.findFirst({
      where: { userId: firstCustomer.id },
    });
    if (!existingTicket) {
      await prisma.supportTicket.create({
        data: {
          userId: firstCustomer.id,
          subject: 'Question about sizing for leggings',
          status: SupportTicketStatus.OPEN,
          priority: SupportTicketPriority.NORMAL,
          assignedToId: staff?.id,
          messages: {
            create: {
              senderId: firstCustomer.id,
              body: 'Hi, do your High-Waist Seamless Leggings run true to size?',
              isStaff: false,
            },
          },
        },
      });
    }
  }

  logger.log(`Seeded demo customers, orders, invoices, support ticket.`);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}
