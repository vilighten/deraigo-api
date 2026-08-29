import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { QUEUE_NAMES } from '../../jobs/jobs.constants';
import { WebhookDeliveryStatus } from '../../../generated/prisma/client';

/**
 * Fires registered WebhookSubscriptions for a given domain event (e.g.
 * "order.created", "order.refunded" — business modules call
 * `dispatch(event, payload)` from wherever that event actually happens,
 * e.g. inside the orders module's create-order transaction). Delivery
 * itself is queued via BullMQ (core/jobs WebhookDeliveryProcessor) so a
 * slow/down subscriber endpoint never blocks the triggering request.
 */
@Injectable()
export class OutboundWebhookService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.WEBHOOK_DELIVERY) private readonly deliveryQueue: Queue,
  ) {}

  async dispatch(event: string, payload: Record<string, unknown>): Promise<void> {
    const subscriptions = await this.prisma.webhookSubscription.findMany({
      where: { isActive: true, events: { has: event } },
    });

    for (const subscription of subscriptions) {
      const log = await this.prisma.webhookLog.create({
        data: {
          subscriptionId: subscription.id,
          event,
          status: WebhookDeliveryStatus.PENDING,
          payload: payload as any,
        },
      });
      await this.deliveryQueue.add(
        'deliver',
        { webhookLogId: log.id },
        { jobId: log.id }, // idempotent enqueue if dispatch() is ever called twice for the same log
      );
    }
  }
}
