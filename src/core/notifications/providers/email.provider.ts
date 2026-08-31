import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import {
  EmailProvider as IEmailProvider,
  SendResult,
} from './notification-provider.interface';

import { otpEmailTemplate } from '../templates/email/otp.template';
import { welcomeEmailTemplate } from '../templates/email/welcome.template';
import { passwordResetEmailTemplate } from '../templates/email/password-reset.template';
import { emailVerifiedTemplate } from '../templates/email/email-verified.template';
import { loginAlertTemplate } from '../templates/email/login-alert.template';
import { orderConfirmationTemplate } from '../templates/email/order-confirmation.template';
import { orderStatusUpdateTemplate } from '../templates/email/order-status-update.template';

export type EmailFromType = 'auth' | 'support' | 'orders';

@Injectable()
export class ResendEmailProvider implements IEmailProvider, OnModuleInit {
  private readonly logger = new Logger(ResendEmailProvider.name);
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('mail.resendApiKey') ?? '';
    if (!apiKey) {
      this.logger.warn(
        'RESEND_API_KEY is not set. Emails will fail until it is configured.',
      );
    }
    this.resend = new Resend(apiKey);
  }

  async onModuleInit(): Promise<void> {
    const ok = await this.ping();
    if (ok) this.logger.log('Resend (Email) connected successfully.');
    else
      this.logger.warn('Resend (Email) connectivity check failed at startup.');
  }

  // ── Interface contract ───────────────────────────────────────────────────

  async send(to: string, subject: string, html: string): Promise<SendResult> {
    return this.sendWithFrom(to, subject, html, 'auth');
  }

  // ── Shared low-level ─────────────────────────────────────────────────────

  private async sendWithFrom(
    to: string | string[],
    subject: string,
    html: string,
    fromType: EmailFromType = 'auth',
    replyTo?: string,
  ): Promise<SendResult> {
    try {
      const from = this.resolveFrom(fromType);
      const { data, error } = await this.resend.emails.send({
        from,
        to,
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      });

      if (error) {
        this.logger.error(
          { err: new Error(error.message), to, subject },
          'Failed to send email.',
        );
        return { success: false, error: error.message };
      }

      this.logger.log(
        { to, subject, emailId: data?.id },
        'Email sent successfully.',
      );
      return { success: true, providerMessageId: data?.id };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error({ err: error, to, subject }, 'Email sending failed.');
      return { success: false, error: message };
    }
  }

  // ── AUTH (domain helpers — AuthService inhi ko call kare) ────────────────

  async sendOtp(
    to: string,
    otp: string,
    purposeLabel: string,
    ttlSeconds: number,
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      `Your verification code: ${otp}`,
      otpEmailTemplate(otp, purposeLabel, ttlSeconds),
      'auth',
    );
  }

  async sendWelcome(to: string, firstName: string): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      'Welcome to Deraigo',
      welcomeEmailTemplate(firstName),
      'auth',
    );
  }

  async sendPasswordResetOtp(
    to: string,
    otp: string,
    ttlSeconds: number,
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      'Reset your password',
      passwordResetEmailTemplate(otp, ttlSeconds),
      'auth',
    );
  }

  async sendEmailVerifiedNotice(
    to: string,
    firstName: string,
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      'Your email has been verified',
      emailVerifiedTemplate(firstName),
      'auth',
    );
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
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      'New sign-in to your account',
      loginAlertTemplate(params),
      'auth',
    );
  }

  // ── ORDERS ───────────────────────────────────────────────────────────────

  async sendOrderConfirmation(
    to: string,
    params: {
      orderNumber: string;
      customerName: string;
      items: Array<{ name: string; quantity: number; price: number }>;
      total: number;
      shippingAddress: string;
    },
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      `Order Confirmed - #${params.orderNumber}`,
      orderConfirmationTemplate(params),
      'orders',
    );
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
  ): Promise<SendResult> {
    return this.sendWithFrom(
      to,
      `Order Update - #${params.orderNumber}`,
      orderStatusUpdateTemplate(params),
      'orders',
    );
  }

  // ── Health ───────────────────────────────────────────────────────────────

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
