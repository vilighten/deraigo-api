import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { QUEUE_NAMES, AbandonedCartJobData } from '../jobs.constants';
import { NotificationsService } from '../../notifications/notifications.service';
import { NotificationType, Prisma } from '../../../generated/prisma/client';

/**
 * Enqueued (with a delay, e.g. 2h) whenever a Bag is updated and checkout
 * hasn't completed by then — the enqueue side lives in the future `orders`
 * / `bag` business module, not here. This processor snapshots the bag into
 * AbandonedBag and sends a recovery nudge if the cart is still unconverted
 * by the time the delayed job fires.
 */
@Processor(QUEUE_NAMES.ABANDONED_CART)
export class AbandonedCartProcessor extends WorkerHost {
  private readonly logger = new Logger(AbandonedCartProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {
    super();
  }

  async process(job: Job<AbandonedCartJobData>): Promise<void> {
    const bag = await this.prisma.bag.findUnique({
      where: { id: job.data.bagId },
      include: { items: true },
    });
    if (!bag || bag.items.length === 0) return;

    await this.prisma.abandonedBag.create({
      data: {
        userId: job.data.userId,
        items: bag.items as unknown as Prisma.InputJsonValue,
      },
    });

    if (job.data.userId) {
      // createAndPush() writes the Notification row AND pushes it live over
      // WebSocket in one call — this is the same method every other
      // module uses to notify a user, so the abandoned-cart nudge behaves
      // identically to any other in-app notification (shows in the bell,
      // arrives in real time if they have a tab open).
      await this.notifications.createAndPush({
        receiverId: job.data.userId,
        title: 'You left something in your bag',
        message:
          'Your items are still waiting — complete your order before they sell out.',
        type: NotificationType.PROMOTION,
      });
    }
  }
}
