import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { QUEUE_NAMES } from './jobs.constants';
import { WebhookDeliveryProcessor } from './processors/webhook-delivery.processor';
import { AbandonedCartProcessor } from './processors/abandoned-cart.processor';
import { NotificationsProcessor } from './processors/notifications.processor';
import { CleanupTasksService } from './cleanup-tasks.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL ?? 'redis://localhost:6379' },
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.NOTIFICATIONS },
      {
        name: QUEUE_NAMES.WEBHOOK_DELIVERY,
        defaultJobOptions: {
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
        },
      },
      { name: QUEUE_NAMES.ABANDONED_CART },
      { name: QUEUE_NAMES.ORDER_TIMEOUT },
      { name: QUEUE_NAMES.REPORTS },
    ),
    NotificationsModule, // ← ADD THIS
  ],
  providers: [
    WebhookDeliveryProcessor,
    AbandonedCartProcessor,
    NotificationsProcessor,
    CleanupTasksService,
  ],
  exports: [BullModule],
})
export class JobsModule {}
