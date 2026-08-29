import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  RawBody,
} from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator';
import { InboundWebhookService } from './inbound-webhook.service';

/**
 * One route per provider so signature verification (different scheme per
 * gateway/courier) stays isolated. Every request is logged to WebhookEvent
 * FIRST, before any business processing — see schema doc: externalEventId
 * + provider is unique so a retried delivery can never be double-processed.
 *
 * Actual business reaction (mark Order paid, update ShippingStatus, etc.)
 * is intentionally NOT wired here — it belongs in the `orders`/`shipping`
 * business modules, which will listen for processed WebhookEvent rows
 * (via a queue job or a direct call from InboundWebhookService.process()).
 * This controller's job stops at "safely received and verified".
 */
@Controller({ path: 'webhooks', version: '1' })
export class InboundWebhookController {
  constructor(private readonly inboundWebhookService: InboundWebhookService) {}

  @Public()
  @Post(':provider')
  @HttpCode(HttpStatus.OK)
  async receive(
    @Param('provider') provider: string,
    @Headers() headers: Record<string, string>,
    @Body() body: any,
    @RawBody() rawBody: Buffer,
  ) {
    return this.inboundWebhookService.receiveAndLog(
      provider,
      headers,
      body,
      rawBody,
    );
  }
}
