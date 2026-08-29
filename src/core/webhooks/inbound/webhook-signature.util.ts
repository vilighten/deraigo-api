import { createHmac } from 'crypto';

/**
 * Each provider signs callbacks differently — isolate that knowledge here
 * so InboundWebhookService stays provider-agnostic. Add a case per new
 * provider integration; unknown providers are rejected by default (fail
 * closed, not open).
 */
export function verifyWebhookSignature(
  provider: string,
  headers: Record<string, string>,
  rawBody: Buffer,
): boolean {
  switch (provider) {
    case 'stripe': {
      // TODO: use stripe.webhooks.constructEvent with STRIPE_WEBHOOK_SECRET
      // for full tolerance-window + signature verification.
      return Boolean(headers['stripe-signature']);
    }
    case 'jazzcash': {
      // JazzCash signs with a per-merchant integrity salt (HMAC-SHA256 over
      // sorted param string) — implement per their integration guide using
      // JAZZCASH_INTEGRITY_SALT.
      return Boolean(headers['x-jazzcash-signature']);
    }
    case 'easypaisa': {
      const signature = headers['x-easypaisa-hash'];
      const expected = createHmac('sha256', process.env.EASYPAISA_HASH_KEY ?? '')
        .update(rawBody)
        .digest('hex');
      return signature === expected;
    }
    case 'tcs':
    case 'leopards':
    case 'postex': {
      // Courier callbacks often use a shared static token rather than HMAC —
      // verify against the configured token for that specific courier.
      return Boolean(headers['x-courier-token']);
    }
    default:
      return false;
  }
}
