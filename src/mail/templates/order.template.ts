export function orderConfirmationTemplate(params: {
  orderNumber: string;
  customerName: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  shippingAddress: string;
}): string {
  const itemsRows = params.items
    .map(
      (item) => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.name}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">Rs. ${item.price.toFixed(2)}</td>
        </tr>`,
    )
    .join('');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
      <h2>Order Confirmed</h2>
      <p>Hi ${params.customerName},</p>
      <p>Thank you for your order! Your order <strong>#${params.orderNumber}</strong> has been received.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <thead>
          <tr>
            <th style="text-align: left; padding: 8px; border-bottom: 2px solid #333;">Item</th>
            <th style="text-align: center; padding: 8px; border-bottom: 2px solid #333;">Qty</th>
            <th style="text-align: right; padding: 8px; border-bottom: 2px solid #333;">Price</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <p style="font-size: 18px; font-weight: bold; text-align: right;">Total: Rs. ${params.total.toFixed(2)}</p>
      <p><strong>Shipping to:</strong><br/>${params.shippingAddress}</p>
    </div>
  `;
}

export function orderStatusUpdateTemplate(params: {
  orderNumber: string;
  customerName: string;
  status: string;
  trackingNumber?: string;
  courier?: string;
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>Order Update</h2>
      <p>Hi ${params.customerName},</p>
      <p>Your order <strong>#${params.orderNumber}</strong> status has been updated to:</p>
      <p style="font-size: 20px; font-weight: bold; color: #111;">${params.status}</p>
      ${
        params.trackingNumber
          ? `<p>Tracking Number: <strong>${params.trackingNumber}</strong>${
              params.courier ? ` (${params.courier})` : ''
            }</p>`
          : ''
      }
    </div>
  `;
}
