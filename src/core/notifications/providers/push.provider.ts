import { Injectable, Logger } from '@nestjs/common';
import { PushProvider, SendResult } from './notification-provider.interface';

@Injectable()
export class FcmPushProvider implements PushProvider {
  private readonly logger = new Logger(FcmPushProvider.name);

  async send(
    token: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<SendResult> {
    // TODO: wire up firebase-admin using FCM_SERVER_KEY / service account.
    this.logger.debug(`[stub] push -> ${token}: ${title}`);
    return { success: true, providerMessageId: 'stub' };
  }
}
