import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { QUEUE_NAMES, WebhookDeliveryJobData } from '../jobs.constants';
import { WebhookDeliveryStatus } from '../../../generated/prisma/client';
import { createHmac } from 'crypto';

/**
 * Consumes WebhookLog rows queued by core/webhooks (outbound side). Retries
 * with exponential backoff are configured at enqueue time
 * (webhook-dispatch.service.ts); this processor just executes one attempt
 * and records the result.
 */
@Processor(QUEUE_NAMES.WEBHOOK_DELIVERY)
export class WebhookDeliveryProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhookDeliveryProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<WebhookDeliveryJobData>): Promise<void> {
    const log = await this.prisma.webhookLog.findUnique({
      where: { id: job.data.webhookLogId },
      include: { subscription: true },
    });
    if (!log) {
      this.logger.warn(
        `WebhookLog ${job.data.webhookLogId} not found — skipping`,
      );
      return;
    }

    const body = JSON.stringify(log.payload);
    const signature = createHmac('sha256', log.subscription.secret)
      .update(body)
      .digest('hex');

    try {
      const response = await fetch(log.subscription.targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Deraigo-Signature': signature,
        },
        body,
      });

      const responseBody = await response.text();

      await this.prisma.webhookLog.update({
        where: { id: log.id },
        data: {
          status: response.ok
            ? WebhookDeliveryStatus.SUCCESS
            : WebhookDeliveryStatus.FAILED,
          responseCode: response.status,
          responseBody: responseBody.slice(0, 2000),
          attempts: { increment: 1 },
        },
      });

      if (!response.ok) {
        throw new Error(`Webhook target responded ${response.status}`);
      }
    } catch (err) {
      await this.prisma.webhookLog.update({
        where: { id: log.id },
        data: {
          status: WebhookDeliveryStatus.RETRYING,
          attempts: { increment: 1 },
          responseBody: (err as Error).message,
        },
      });
      throw err; // let BullMQ's retry/backoff policy handle re-queueing
    }
  }
}
