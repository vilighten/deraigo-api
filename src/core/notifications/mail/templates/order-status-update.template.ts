import { baseEmailLayout } from './base-layout.template';
import { statusBadge, primaryButton, type BadgeTone } from './components';

/** Maps common order statuses to a badge tone so the color is meaningful, not random. */
function toneForStatus(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (s.includes('cancel') || s.includes('fail')) return 'danger';
  if (s.includes('deliver') || s.includes('complete')) return 'success';
  if (s.includes('pending') || s.includes('process')) return 'warning';
  return 'info';
}

export function orderStatusUpdateTemplate(params: {
  orderNumber: string;
  customerName: string;
  status: string;
  trackingNumber?: string;
  courier?: string;
  trackingUrl?: string;
}): string {
  const {
    orderNumber,
    customerName,
    status,
    trackingNumber,
    courier,
    trackingUrl,
  } = params;

  const body = `
    <p style="margin:0 0 16px;">Hi ${customerName},</p>
    <p style="margin:0 0 16px;">Your order <strong>#${orderNumber}</strong> status has been updated to:</p>
    <p style="margin:0 0 20px;">${statusBadge(status, toneForStatus(status))}</p>
    ${
      trackingNumber
        ? `<p style="margin:0 0 16px;color:#374151;">Tracking Number: <strong>${trackingNumber}</strong>${
            courier ? ` (${courier})` : ''
          }</p>`
        : ''
    }
    ${trackingUrl ? primaryButton('Track your order', trackingUrl) : ''}
  `;
  return baseEmailLayout('Order status update', body);
}
