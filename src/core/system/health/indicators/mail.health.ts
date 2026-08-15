import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';
import { MailService } from '../../../notifications/mail/mail.service';

@Injectable()
export class MailHealthIndicator extends HealthIndicator {
  constructor(private readonly mailService: MailService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const isUp = await this.mailService.ping();
      return this.getStatus(key, isUp);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      // Mail service down shouldn't fail the whole app's health -
      // report it non-fatally, same as Cloudinary.
      return this.getStatus(key, false, { message });
    }
  }
}
