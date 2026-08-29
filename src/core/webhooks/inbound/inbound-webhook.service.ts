import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { verifyWebhookSignature } from './webhook-signature.util';
import { WebhookInboundStatus } from '../../../generated/prisma/client';

@Injectable()
export class InboundWebhookService {
  private readonly logger = new Logger(InboundWebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  async receiveAndLog(
    provider: string,
    headers: Record<string, string>,
    body: any,
    rawBody: Buffer,
  ): Promise<{ received: boolean }> {
    const isValid = verifyWebhookSignature(provider, headers, rawBody);
    if (!isValid) {
      this.logger.warn(`Rejected webhook from ${provider}: signature verification failed`);
      throw new BadRequestException('Invalid webhook signature');
    }

    const externalEventId = this.extractExternalEventId(provider, body);
    const eventType = this.extractEventType(provider, body);

    try {
      await this.prisma.webhookEvent.create({
        data: {
          provider,
          eventType,
          externalEventId,
          payload: body,
          headers: headers as any,
          status: WebhookInboundStatus.RECEIVED,
        },
      });
    } catch (err: any) {
      // Unique constraint on [provider, externalEventId] — this is a
      // retried delivery of an event we've already logged. Acknowledge
      // with 200 so the provider stops retrying; do NOT reprocess.
      if (err.code === 'P2002') {
        this.logger.log(`Duplicate webhook delivery ignored: ${provider}/${externalEventId}`);
        return { received: true };
      }
      throw err;
    }

    // Business-module reaction happens out-of-band (queue consumer or a
    // scheduled sweep of RECEIVED events) — deliberately not inline here
    // so a slow downstream handler never blocks the provider's callback.
    return { received: true };
  }

  private extractExternalEventId(provider: string, body: any): string | undefined {
    if (provider === 'stripe') return body?.id;
    if (provider === 'jazzcash') return body?.pp_TxnRefNo;
    if (provider === 'easypaisa') return body?.transactionId;
    return body?.eventId ?? body?.id ?? undefined;
  }

  private extractEventType(provider: string, body: any): string {
    if (provider === 'stripe') return body?.type ?? 'unknown';
    return body?.event ?? body?.status ?? 'unknown';
  }
}
