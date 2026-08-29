/**
 * Central registry of queue names + job payload shapes so producers
 * (business modules, to come later) and processors (this module) stay in
 * sync without importing each other's internals.
 */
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
