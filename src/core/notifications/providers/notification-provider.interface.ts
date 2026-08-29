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
