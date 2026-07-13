import { baseEmailLayout } from './base-layout.template';

export function emailVerifiedTemplate(firstName: string): string {
  const body = `
    <p style="margin:0 0 16px;">Hi ${firstName},</p>
    <p style="margin:0;">Your email address has been verified successfully. You now have full access to your account.</p>
  `;
  return baseEmailLayout('Email verified', body);
}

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
    <p style="margin:0 0 16px;">We noticed a new sign-in to your account:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;color:#374151;">
      <tr><td style="padding:4px 0;width:120px;color:#6b7280;">Time</td><td>${time}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Device</td><td>${os ?? 'Unknown'} · ${browser ?? 'Unknown'}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">IP Address</td><td>${ipAddress ?? 'Unknown'}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Location</td><td>${location ?? 'Unknown'}</td></tr>
    </table>
    <p style="margin:0;color:#6b7280;">If this wasn't you, please reset your password immediately and review your active sessions.</p>
  `;
  return baseEmailLayout('New sign-in detected', body);
}
