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

const logger = new Logger('seedPlatformWebhooks');

function fakeHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function seedPlatformAndWebhooks(
  prisma: PrismaClient,
): Promise<void> {
  // ── Redirect (old slug → new slug) ──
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

  // ── IntegrationSetting ──
  const integrations = [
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
  ];
  for (const i of integrations) {
    await prisma.integrationSetting.upsert({
      where: { provider: i.provider },
      update: {},
      create: {
        provider: i.provider,
        config: i.config,
        isEnabled: i.isEnabled,
      },
    });
  }

  // ── FeatureFlag ──
  const flags = [
    {
      key: 'insider_points_v2',
      name: 'Insider Points V2',
      isEnabledStore: false,
      isEnabledInsider: true,
      isEnabledAdmin: true,
    },
    {
      key: 'flash_sale_countdown',
      name: 'Flash Sale Countdown Banner',
      isEnabledStore: true,
      isEnabledInsider: true,
      isEnabledAdmin: false,
    },
    {
      key: 'gift_card_checkout',
      name: 'Gift Card at Checkout',
      isEnabledStore: true,
      isEnabledInsider: true,
      isEnabledAdmin: true,
    },
  ];
  for (const f of flags) {
    await prisma.featureFlag.upsert({
      where: { key: f.key },
      update: {},
      create: f,
    });
  }

  // ── ConsentLog + DataDeletionRequest ──
  const customer = await prisma.user.findFirst({ where: { type: 'CUSTOMER' } });
  if (customer) {
    const existingConsent = await prisma.consentLog.findFirst({
      where: { userId: customer.id },
    });
    if (!existingConsent) {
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

    const existingDeletion = await prisma.dataDeletionRequest.findFirst({
      where: { userId: customer.id },
    });
    if (!existingDeletion) {
      // Illustrative row only — status kept PENDING so it doesn't imply a
      // real account was ever deleted in this dev/staging environment.
      await prisma.dataDeletionRequest.create({
        data: {
          userId: customer.id,
          status: DataDeletionRequestStatus.PENDING,
          reason: 'Dev/staging sample request — not actioned',
        },
      });
    }
  }

  // ── ApiKey ──
  const existingKey = await prisma.apiKey.findFirst({
    where: { name: 'Daraz Sync Integration' },
  });
  if (!existingKey) {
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

  // ── WebhookSubscription (outbound) + WebhookLog ──
  const existingSub = await prisma.webhookSubscription.findFirst({
    where: { name: 'ERP Order Sync' },
  });
  const subscription =
    existingSub ??
    (await prisma.webhookSubscription.create({
      data: {
        name: 'ERP Order Sync',
        targetUrl: 'https://erp.deraigo.pk/webhooks/orders',
        secret: fakeHash('erp-webhook-secret'),
        events: ['order.created', 'order.refunded'],
        isActive: true,
      },
    }));

  const existingLog = await prisma.webhookLog.findFirst({
    where: { subscriptionId: subscription.id },
  });
  if (!existingLog) {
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

  // ── WebhookEvent (inbound, e.g. a payment gateway callback) ──
  const externalEventId = 'evt_dev_fake_0001';
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: {
      provider_externalEventId: { provider: 'jazzcash', externalEventId },
    },
  });
  if (!existingEvent) {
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
    'Seeded redirects, integration settings, feature flags, consent logs, a data deletion request, an API key, and inbound/outbound webhook records.',
  );
}
