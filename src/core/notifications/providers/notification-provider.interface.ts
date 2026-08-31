export type NotificationChannelKind =
  'email' | 'sms' | 'push' | 'whatsapp' | 'in_app';
export interface SendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface EmailProvider {
  send(to: string, subject: string, html: string): Promise<SendResult>;
}

export interface SmsProvider {
  send(to: string, body: string): Promise<SendResult>;
}

export interface PushProvider {
  send(
    token: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<SendResult>;
}

/** DI tokens — class names se clash avoid */
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
export const SMS_PROVIDER = Symbol('SMS_PROVIDER');
export const PUSH_PROVIDER = Symbol('PUSH_PROVIDER');
