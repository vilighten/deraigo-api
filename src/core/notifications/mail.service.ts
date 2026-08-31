import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import { otpEmailTemplate } from './templates/email/otp.template';
import { welcomeEmailTemplate } from './templates/email/welcome.template';
import { passwordResetEmailTemplate } from './templates/email/password-reset.template';
import { emailVerifiedTemplate } from './templates/email/email-verified.template';
import { loginAlertTemplate } from './templates/email/login-alert.template';
import { orderConfirmationTemplate } from './templates/email/order-confirmation.template';
import { orderStatusUpdateTemplate } from './templates/email/order-status-update.template';

export type EmailFromType = 'auth' | 'support' | 'orders';

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: EmailFromType;
  replyTo?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('mail.resendApiKey');

    if (!apiKey) {
      this.logger.warn(
        'RESEND_API_KEY is not set. Emails will fail until it is configured.',
      );
    }

    this.resend = new Resend(apiKey);
  }

  async onModuleInit(): Promise<void> {
    const isUp = await this.ping();
    if (isUp) {
      this.logger.log('Resend (Mail) connected successfully.');
    } else {
      this.logger.warn('Resend (Mail) connectivity check failed at startup.');
    }
  }

  /**
   * Generic low-level send - every specific email method below funnels
   * through this, so retry/logging/error-handling logic lives in one place.
   */
  async send(options: SendEmailOptions): Promise<void> {
    const from = this.resolveFrom(options.from);

    try {
      const { data, error } = await this.resend.emails.send({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        ...(options.replyTo ? { reply_to: options.replyTo } : {}),
      });

      if (error) {
        this.logger.error(
          {
            err: new Error(error.message),
            to: options.to,
            subject: options.subject,
          },
          'Failed to send email.',
        );
        throw new Error(error.message);
      }

      this.logger.log(
        { to: options.to, subject: options.subject, emailId: data?.id },
        'Email sent successfully.',
      );
    } catch (error: unknown) {
      this.logger.error(
        {
          err: error instanceof Error ? error : new Error(String(error)),
          to: options.to,
          subject: options.subject,
        },
        'Email sending failed.',
      );
      throw error;
    }
  }

  // ---------- AUTH emails (from: auth) ----------

  async sendOtp(
    to: string,
    otp: string,
    purposeLabel: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.send({
      to,
      from: 'auth',
      subject: `Your verification code: ${otp}`,
      html: otpEmailTemplate(otp, purposeLabel, ttlSeconds),
    });
  }

  async sendWelcome(to: string, firstName: string): Promise<void> {
    await this.send({
      to,
      from: 'auth',
      subject: 'Welcome to Deraigo',
      html: welcomeEmailTemplate(firstName),
    });
  }

  async sendPasswordResetOtp(
    to: string,
    otp: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.send({
      to,
      from: 'auth',
      subject: 'Reset your password',
      html: passwordResetEmailTemplate(otp, ttlSeconds),
    });
  }

  async sendEmailVerifiedNotice(to: string, firstName: string): Promise<void> {
    await this.send({
      to,
      from: 'auth',
      subject: 'Your email has been verified',
      html: emailVerifiedTemplate(firstName),
    });
  }

  async sendLoginAlert(
    to: string,
    params: {
      firstName: string;
      browser: string | null;
      os: string | null;
      ipAddress: string | null;
      location: string | null;
      time: string;
    },
  ): Promise<void> {
    await this.send({
      to,
      from: 'auth',
      subject: 'New sign-in to your account',
      html: loginAlertTemplate(params),
    });
  }

  // ---------- ORDER emails (from: orders) ----------

  async sendOrderConfirmation(
    to: string,
    params: {
      orderNumber: string;
      customerName: string;
      items: Array<{ name: string; quantity: number; price: number }>;
      total: number;
      shippingAddress: string;
    },
  ): Promise<void> {
    await this.send({
      to,
      from: 'orders',
      subject: `Order Confirmed - #${params.orderNumber}`,
      html: orderConfirmationTemplate(params),
    });
  }

  async sendOrderStatusUpdate(
    to: string,
    params: {
      orderNumber: string;
      customerName: string;
      status: string;
      trackingNumber?: string;
      courier?: string;
    },
  ): Promise<void> {
    await this.send({
      to,
      from: 'orders',
      subject: `Order Update - #${params.orderNumber}`,
      html: orderStatusUpdateTemplate(params),
    });
  }

  // ---------- Health check ----------

  async ping(): Promise<boolean> {
    try {
      const apiKey = this.configService.get<string>('mail.resendApiKey');
      if (!apiKey) return false;

      const { error } = await this.resend.domains.list();
      if (error) {
        const msg = error.message?.toLowerCase() ?? '';
        return msg.includes('restricted') || msg.includes('permission');
      }
      return true;
    } catch (err: unknown) {
      this.logger.error({ err }, 'Resend ping failed');
      return false;
    }
  }

  private resolveFrom(type: EmailFromType = 'auth'): string {
    const address = this.configService.get<string>(`mail.from.${type}`);

    if (!address) {
      throw new Error(`No "from" address configured for mail.from.${type}`);
    }

    return address;
  }
}
