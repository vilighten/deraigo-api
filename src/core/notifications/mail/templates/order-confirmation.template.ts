import { baseEmailLayout } from './base-layout.template';
import { orderItemsTable, statusBadge } from './components';

export function orderConfirmationTemplate(params: {
  orderNumber: string;
  customerName: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  shippingAddress: string;
  currency?: string;
}): string {
  const {
    orderNumber,
    customerName,
    items,
    total,
    shippingAddress,
    currency = 'Rs.',
  } = params;

  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hi ${customerName},</p>
    <p style="margin:0 0 16px;">${statusBadge('Order Confirmed', 'success')}</p>
    <p style="margin:0 0 8px;">Thank you for your order! Your order <strong>#${orderNumber}</strong> has been received and is being processed.</p>

    ${orderItemsTable(items, currency)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 28px;">
      <tr>
        <td style="text-align:right;font-size:17px;font-weight:800;color:#0a0a0a;">
          Total: ${currency} ${total.toFixed(2)}
        </td>
      </tr>
    </table>

    <p style="margin:0 0 4px;font-weight:700;color:#111827;font-size:14px;">Shipping to</p>
    <p style="margin:0;color:#6b7280;font-size:14px;line-height:1.5;">${shippingAddress}</p>
  `;
  return baseEmailLayout('Order confirmed', body);
}
