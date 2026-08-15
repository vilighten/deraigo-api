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
    <p style="margin:0 0 16px;">Hi ${firstName},</p>
    <p style="margin:0 0 8px;">We noticed a new sign-in to your account:</p>
    ${securityAlertCard(
      [
        { label: 'Time', value: time },
        {
          label: 'Device',
          value: `${os ?? 'Unknown'} &middot; ${browser ?? 'Unknown'}`,
        },
        { label: 'IP Address', value: ipAddress ?? 'Unknown' },
        { label: 'Location', value: location ?? 'Unknown' },
      ],
      'warning',
    )}
    ${primaryButton('Review account activity', 'https://deraigo.com/account/security')}
    <p style="margin:0;color:#6b7280;">If this wasn't you, please reset your password immediately and review your active sessions.</p>
  `;
  return baseEmailLayout('New sign-in detected', body);
}
