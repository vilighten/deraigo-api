import { baseEmailLayout } from './base-layout.template';
import { securityAlertCard, primaryButton } from './components';

export function loginAlertTemplate(params: {
  firstName: string;
  browser: string | null;
  os: string | null;
  ipAddress: string | null;
  location: string | null;
  time: string;
}): string {
  const { firstName, browser, os, ipAddress, location, time } = params;

  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hi ${firstName},</p>
    <p style="margin:0 0 8px;">We noticed a new sign-in to your account:</p>
    ${securityAlertCard(
      [
        { label: 'Time', value: time },
        {
          label: 'Device',
          value: `${os ?? 'Unknown'} · ${browser ?? 'Unknown'}`,
        },
        { label: 'IP Address', value: ipAddress ?? 'Unknown' },
        { label: 'Location', value: location ?? 'Unknown' },
      ],
      'warning',
    )}
    ${primaryButton('Review account activity', 'https://deraigo.com/account/security')}
    <p style="margin:0;color:#6b7280;font-size:13px;">If this wasn’t you, please reset your password immediately and review your active sessions.</p>
  `;
  return baseEmailLayout('New sign-in detected', body);
}
