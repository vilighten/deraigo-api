import { Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  PrismaClient,
  ConsentType,
  DataDeletionRequestStatus,
  ApiKeyScope,
  WebhookInboundStatus,
  WebhookDeliveryStatus,
} from '../../generated/prisma/client';
import { FEATURE_FLAGS_SEED } from './data/constants';

const logger = new Logger('seedPlatformWebhooks');

function fakeHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function seedPlatformAndWebhooks(
  prisma: PrismaClient,
): Promise<void> {
  await prisma.redirect.upsert({
    where: { fromPath: '/shop/old-sports-bras' },
    update: {},
    create: {
      fromPath: '/shop/old-sports-bras',
      toPath: '/shop/women-sports-bras',
      statusCode: 301,
      isActive: true,
    },
  });

  for (const i of [
    {
      provider: 'stripe',
      config: { publishableKey: 'pk_test_dev_fake', webhookConfigured: true },
      isEnabled: true,
    },
    {
      provider: 'jazzcash',
      config: { merchantId: 'DEV-MERCHANT-001' },
      isEnabled: true,
    },
    {
      provider: 'easypaisa',
      config: { storeId: 'DEV-STORE-001' },
      isEnabled: false,
    },
    {
      provider: 'daraz',
      config: { sellerShortCode: 'PK2NBYD94K8' },
      isEnabled: true,
    },
  ]) {
    await prisma.integrationSetting.upsert({
      where: { provider: i.provider },
      update: {},
      create: i,
    });
  }

  // ── Feature Flags ──
  for (const f of FEATURE_FLAGS_SEED) {
    await prisma.featureFlag.upsert({
      where: { key: f.key },
      update: {},
      create: {
        key: f.key,
        name: f.name,
        isEnabledStore: (f as any).isEnabledStore ?? false,
        isEnabledInsider: (f as any).isEnabledInsider ?? false,
        isEnabledAdmin: (f as any).isEnabledAdmin ?? false,
      },
    });
  }

  const customer = await prisma.user.findFirst({ where: { type: 'CUSTOMER' } });
  if (customer) {
    if (
      !(await prisma.consentLog.findFirst({ where: { userId: customer.id } }))
    ) {
      await prisma.consentLog.createMany({
        data: [
          {
            userId: customer.id,
            type: ConsentType.TERMS_OF_SERVICE,
            granted: true,
            source: 'signup_form',
          },
          {
            userId: customer.id,
            type: ConsentType.MARKETING_EMAIL,
            granted: true,
            source: 'signup_form',
          },
          {
            userId: customer.id,
            type: ConsentType.COOKIES_ANALYTICS,
            granted: true,
            source: 'cookie_banner',
          },
        ],
      });
    }
    if (
      !(await prisma.dataDeletionRequest.findFirst({
        where: { userId: customer.id },
      }))
    ) {
      await prisma.dataDeletionRequest.create({
        data: {
          userId: customer.id,
          status: DataDeletionRequestStatus.PENDING,
          reason: 'Dev/staging sample request — not actioned',
        },
      });
    }
  }

  if (
    !(await prisma.apiKey.findFirst({
      where: { name: 'Daraz Sync Integration' },
    }))
  ) {
    await prisma.apiKey.create({
      data: {
        name: 'Daraz Sync Integration',
        keyHash: fakeHash('drg_live_dev_fake_key_001'),
        prefix: 'drg_live_',
        scope: ApiKeyScope.READ_WRITE,
        isActive: true,
      },
    });
  }

  let subscription = await prisma.webhookSubscription.findFirst({
    where: { name: 'ERP Order Sync' },
  });
  if (!subscription) {
    subscription = await prisma.webhookSubscription.create({
      data: {
        name: 'ERP Order Sync',
        targetUrl: 'https://erp.deraigo.pk/webhooks/orders',
        secret: fakeHash('erp-webhook-secret'),
        events: ['order.created', 'order.refunded'],
        isActive: true,
      },
    });
  }

  if (
    !(await prisma.webhookLog.findFirst({
      where: { subscriptionId: subscription.id },
    }))
  ) {
    const order = await prisma.order.findFirst();
    await prisma.webhookLog.create({
      data: {
        subscriptionId: subscription.id,
        event: 'order.created',
        status: WebhookDeliveryStatus.SUCCESS,
        payload: {
          orderId: order?.id ?? 'dev-fake-order-id',
          orderNumber: order?.orderNumber ?? 'DRG-DEV-0001',
        },
        responseCode: 200,
        attempts: 1,
      },
    });
  }

  const externalEventId = 'evt_dev_fake_0001';
  if (
    !(await prisma.webhookEvent.findUnique({
      where: {
        provider_externalEventId: { provider: 'jazzcash', externalEventId },
      },
    }))
  ) {
    await prisma.webhookEvent.create({
      data: {
        provider: 'jazzcash',
        eventType: 'payment.success',
        externalEventId,
        payload: {
          txnRefNo: 'T20260828000001',
          amount: '2490',
          status: 'Success',
        },
        status: WebhookInboundStatus.PROCESSED,
        processedAt: new Date(),
      },
    });
  }

  logger.log(
    'Seeded redirects, integrations, feature flags, consent, API key, webhooks.',
  );
}
