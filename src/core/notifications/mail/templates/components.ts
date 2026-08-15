/**
 * Reusable "widgets" used across templates so every email
 * (OTP, alerts, orders, badges) shares the exact same visual language.
 */

export function otpCard(otp: string): string {
  return `
    <div style="margin:28px 0;text-align:center;">
      <span style="display:inline-block;padding:16px 32px;background-color:#f3f4f6;border:1px solid #e5e7eb;border-radius:10px;font-size:30px;font-weight:800;letter-spacing:8px;color:#0a0a0a;">${otp}</span>
    </div>
  `;
}

export function primaryButton(label: string, url: string): string {
  return `
    <div style="margin:28px 0;text-align:center;">
      <a href="${url}" style="display:inline-block;padding:14px 32px;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:8px;letter-spacing:.3px;">${label}</a>
    </div>
  `;
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info';

const badgeColors: Record<BadgeTone, { bg: string; text: string }> = {
  success: { bg: '#e6f4ea', text: '#1e7e34' },
  warning: { bg: '#fff4e5', text: '#b45309' },
  danger: { bg: '#fdecec', text: '#c0392b' },
  info: { bg: '#e8f0fe', text: '#2563eb' },
};

export function statusBadge(label: string, tone: BadgeTone = 'info'): string {
  const c = badgeColors[tone];
  return `<span style="display:inline-block;padding:6px 14px;background-color:${c.bg};color:${c.text};font-size:12px;font-weight:700;letter-spacing:.3px;border-radius:999px;text-transform:uppercase;">${label}</span>`;
}

/** Boxed key/value card used for login alerts, security notices, etc. */
export function infoCard(
  rows: Array<{ label: string; value: string }>,
): string {
  const rowsHtml = rows
    .map(
      (r) => `
        <tr>
          <td style="padding:6px 0;width:120px;color:#6b7280;font-size:13px;vertical-align:top;">${r.label}</td>
          <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:600;">${r.value}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#fafafa;border:1px solid #eeeeee;border-radius:12px;">
      <tr>
        <td style="padding:20px 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>
        </td>
      </tr>
    </table>
  `;
}

/** Same visual style as infoCard, but tinted for a warning/danger security alert. */
export function securityAlertCard(
  rows: Array<{ label: string; value: string }>,
  tone: 'warning' | 'danger' = 'warning',
): string {
  const border = tone === 'danger' ? '#f5c6c6' : '#f3dfae';
  const bg = tone === 'danger' ? '#fdecec' : '#fff8ec';
  const rowsHtml = rows
    .map(
      (r) => `
        <tr>
          <td style="padding:6px 0;width:120px;color:#6b7280;font-size:13px;vertical-align:top;">${r.label}</td>
          <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:600;">${r.value}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:${bg};border:1px solid ${border};border-radius:12px;">
      <tr>
        <td style="padding:20px 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>
        </td>
      </tr>
    </table>
  `;
}

export function orderItemsTable(
  items: Array<{ name: string; quantity: number; price: number }>,
  currency = 'Rs.',
): string {
  const rows = items
    .map(
      (item) => `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #eeeeee;color:#111827;font-size:14px;">${item.name}</td>
          <td style="padding:12px 0;border-bottom:1px solid #eeeeee;text-align:center;color:#6b7280;font-size:14px;">${item.quantity}</td>
          <td style="padding:12px 0;border-bottom:1px solid #eeeeee;text-align:right;color:#111827;font-size:14px;font-weight:600;">${currency} ${item.price.toFixed(2)}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left;padding:0 0 10px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:12px;text-transform:uppercase;letter-spacing:.3px;">Item</th>
          <th style="text-align:center;padding:0 0 10px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:12px;text-transform:uppercase;letter-spacing:.3px;">Qty</th>
          <th style="text-align:right;padding:0 0 10px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:12px;text-transform:uppercase;letter-spacing:.3px;">Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
