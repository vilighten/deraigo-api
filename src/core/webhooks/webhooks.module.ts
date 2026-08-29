import { Module } from '@nestjs/common';
import { InboundWebhookController } from './inbound/inbound-webhook.controller';
import { InboundWebhookService } from './inbound/inbound-webhook.service';
import { OutboundWebhookService } from './outbound/outbound-webhook.service';
import { WebhookSubscriptionService } from './outbound/subscription.service';
import { WebhookSubscriptionController } from './outbound/subscription.controller';
import { JobsModule } from '../jobs/jobs.module';

@Module({
  imports: [JobsModule],
  controllers: [InboundWebhookController, WebhookSubscriptionController],
  providers: [
    InboundWebhookService,
    OutboundWebhookService,
    WebhookSubscriptionService,
  ],
  exports: [OutboundWebhookService, WebhookSubscriptionService],
})
export class WebhooksModule {}
