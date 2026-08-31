/**
 * Reusable high-end widgets used across all templates.
 */

export function otpCard(otp: string): string {
  return `
    <div style="margin:32px 0;text-align:center;">
      <div style="display:inline-block;padding:18px 36px;background:linear-gradient(180deg,#f9fafb 0%,#f3f4f6 100%);border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
        <span style="font-size:32px;font-weight:800;letter-spacing:10px;color:#0a0a0a;font-family:'SF Mono',SFMono-Regular,ui-monospace,Menlo,monospace;">${otp}</span>
      </div>
    </div>
  `;
}

export function primaryButton(label: string, url: string): string {
  return `
    <div style="margin:28px 0;text-align:center;">
      <a href="${url}" style="display:inline-block;padding:14px 32px;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:8px;letter-spacing:0.2px;">
        ${label}
      </a>
    </div>
  `;
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info';

const badgeColors: Record<BadgeTone, { bg: string; text: string }> = {
  success: { bg: '#ecfdf5', text: '#047857' },
  warning: { bg: '#fffbeb', text: '#b45309' },
  danger: { bg: '#fef2f2', text: '#b91c1c' },
  info: { bg: '#eff6ff', text: '#1d4ed8' },
};

export function statusBadge(label: string, tone: BadgeTone = 'info'): string {
  const c = badgeColors[tone];
  return `
    <span style="display:inline-block;padding:5px 12px;background-color:${c.bg};color:${c.text};font-size:11px;font-weight:700;letter-spacing:0.4px;border-radius:999px;text-transform:uppercase;">
      ${label}
    </span>
  `;
}

export function infoCard(
  rows: Array<{ label: string; value: string }>,
): string {
  const rowsHtml = rows
    .map(
      (r) => `
        <tr>
          <td style="padding:7px 0;width:110px;color:#6b7280;font-size:13px;vertical-align:top;">${r.label}</td>
          <td style="padding:7px 0;color:#111827;font-size:13px;font-weight:600;">${r.value}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background-color:#fafafa;border:1px solid #eeeeee;border-radius:12px;">
      <tr>
        <td style="padding:18px 22px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>
        </td>
      </tr>
    </table>
  `;
}

export function securityAlertCard(
  rows: Array<{ label: string; value: string }>,
  tone: 'warning' | 'danger' = 'warning',
): string {
  const border = tone === 'danger' ? '#fecaca' : '#fde68a';
  const bg = tone === 'danger' ? '#fef2f2' : '#fffbeb';

  const rowsHtml = rows
    .map(
      (r) => `
        <tr>
          <td style="padding:7px 0;width:110px;color:#6b7280;font-size:13px;vertical-align:top;">${r.label}</td>
          <td style="padding:7px 0;color:#111827;font-size:13px;font-weight:600;">${r.value}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background-color:${bg};border:1px solid ${border};border-radius:12px;">
      <tr>
        <td style="padding:18px 22px;">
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
          <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;color:#111827;font-size:14px;">${item.name}</td>
          <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;text-align:center;color:#6b7280;font-size:14px;">${item.quantity}</td>
          <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;text-align:right;color:#111827;font-size:14px;font-weight:600;">${currency} ${item.price.toFixed(2)}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left;padding:0 0 12px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:700;">Item</th>
          <th style="text-align:center;padding:0 0 12px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:700;">Qty</th>
          <th style="text-align:right;padding:0 0 12px;border-bottom:2px solid #0a0a0a;color:#0a0a0a;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:700;">Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
