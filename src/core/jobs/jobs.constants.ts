export const QUEUE_NAMES = {
  NOTIFICATIONS: 'notifications',
  WEBHOOK_DELIVERY: 'webhook-delivery',
  ABANDONED_CART: 'abandoned-cart',
  ORDER_TIMEOUT: 'order-timeout',
  REPORTS: 'reports',
} as const;

export interface WebhookDeliveryJobData {
  webhookLogId: string;
}

export interface AbandonedCartJobData {
  bagId: string;
  userId?: string;
}

export interface BulkPushJobData {
  title: string;
  message: string;
  type: string;
  targetRole?: string;
  redirectUrl?: string;
}

export interface BulkEmailJobData {
  subject: string;
  html: string;
  targetRole?: string;
}
