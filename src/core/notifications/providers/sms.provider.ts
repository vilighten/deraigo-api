import { Injectable, Logger } from '@nestjs/common';
import { SmsProvider, SendResult } from './notification-provider.interface';

@Injectable()
export class TwilioSmsProvider implements SmsProvider {
  private readonly logger = new Logger(TwilioSmsProvider.name);

  async send(to: string, body: string): Promise<SendResult> {
    // TODO: wire up the `twilio` SDK using TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN.
    this.logger.debug(`[stub] sms -> ${to}: ${body}`);
    return { success: true, providerMessageId: 'stub' };
  }
}
