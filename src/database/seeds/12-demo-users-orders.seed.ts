import { Logger } from '@nestjs/common';
import * as argon2 from 'argon2';
import {
  PrismaClient,
  UserStatus,
  Gender,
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

const logger = new Logger('seedDemoUsersOrders');

interface DemoCustomer {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  city: string;
  stateName: string;
  phone: string;
}

const DEMO_CUSTOMERS: DemoCustomer[] = [
  {
    email: 'fatima.khan@example.pk',
    username: 'fatimakhan',
    firstName: 'Fatima',
    lastName: 'Khan',
    gender: Gender.FEMALE,
    city: 'Lahore',
    stateName: 'Punjab',
    phone: '+923001234567',
  },
  {
    email: 'ahmed.raza@example.pk',
    username: 'ahmedraza',
    firstName: 'Ahmed',
    lastName: 'Raza',
    gender: Gender.MALE,
    city: 'Karachi',
    stateName: 'Sindh',
    phone: '+923011234567',
  },
  {
    email: 'ayesha.noor@example.pk',
    username: 'ayeshanoor',
    firstName: 'Ayesha',
    lastName: 'Noor',
    gender: Gender.FEMALE,
    city: 'Islamabad',
    stateName: 'Islamabad Capital Territory',
    phone: '+923021234567',
  },
  {
    email: 'bilal.hussain@example.pk',
    username: 'bilalhussain',
    firstName: 'Bilal',
    lastName: 'Hussain',
    gender: Gender.MALE,
    city: 'Faisalabad',
    stateName: 'Punjab',
    phone: '+923031234567',
  },
];

const DEMO_PASSWORD = 'Deraigo@12345'; // dev/staging only — never reuse in production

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
    logger.warn(
      'No products found — run seedProducts() before seedDemoUsersAndOrders(). Skipping.',
    );
    return;
  }

  for (const def of DEMO_CUSTOMERS) {
    // Check email, phone, AND username — not just email. A prior partial
    // run, or any pre-existing account that happens to reuse one of these
    // phone numbers, would otherwise pass the email check and then blow up
    // on the User.phone unique constraint (exactly what P2002 above means).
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
      logger.log(
        `Skipping ${def.email} — a user already exists with matching email/phone/username (id: ${existingUser.id}).`,
      );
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

    // Wishlist: add 2 random products
    const wishlistPicks = shuffle(products).slice(0, 2);
    for (const p of wishlistPicks) {
      await prisma.wishlist
        .create({ data: { userId: user.id, productId: p.id } })
        .catch(() => undefined);
    }

    // Review: 1 review on a random product
    const reviewProduct = pick(products);
    await prisma.review
      .create({
        data: {
          userId: user.id,
          productId: reviewProduct.id,
          rating: Math.floor(Math.random() * 2) + 4, // 4 or 5 stars
          comment:
            'Great fit and quality — exactly as pictured. Fast delivery too!',
          approved: true,
        },
      })
      .catch(() => undefined);

    // Wallet: referral bonus credit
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

    // One sample order per customer
    const orderProduct = pick(products);
    const variant = orderProduct.variants[0];
    const quantity = 1;
    const unitPrice = Number(variant?.price ?? orderProduct.price);
    const subtotal = unitPrice * quantity;
    const shippingCost = 200;
    const total = subtotal + shippingCost;
    const address = user.addresses[0];

    const order = await prisma.order.create({
      data: {
        orderNumber: `DRG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        checkoutType: CheckoutType.MEMBER,
        channelKey: 'store',
        userId: user.id,
        customerFirstName: def.firstName,
        customerLastName: def.lastName,
        customerEmail: def.email,
        customerPhone: def.phone,
        customerAddress: address.line1,
        customerCity: def.city,
        customerCountry: 'Pakistan',
        currency: 'PKR',
        subtotal,
        shipping: shippingCost,
        total,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        shippingStatus: ShippingStatus.PROCESSING,
        items: {
          create: {
            productId: orderProduct.id,
            variantId: variant?.id,
            name: orderProduct.name,
            image: orderProduct.thumbnail,
            sku: variant?.sku ?? orderProduct.sku,
            size: variant?.sizeName,
            color: variant?.colorName,
            quantity,
            price: unitPrice,
            subtotal,
          },
        },
        timeline: {
          create: { status: OrderTimelineStatus.PENDING, note: 'Order placed' },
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

  // ── One support ticket from the first demo customer ──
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
              body: 'Hi, do your High-Waist Seamless Leggings run true to size? I usually wear a Medium.',
              isStaff: false,
            },
          },
        },
      });
    }
  }

  logger.log(
    `Seeded ${DEMO_CUSTOMERS.length} demo customers with profiles, wallets, reviews, orders, invoices, and a support ticket.`,
  );
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}
