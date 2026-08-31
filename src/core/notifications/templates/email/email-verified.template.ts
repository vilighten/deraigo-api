import { baseEmailLayout } from './base-layout.template';
import { statusBadge } from './components';

export function emailVerifiedTemplate(firstName: string): string {
  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hi ${firstName},</p>
    <p style="margin:0 0 16px;">${statusBadge('Verified', 'success')}</p>
    <p style="margin:0;">Your email address has been verified successfully. You now have full access to your account.</p>
  `;
  return baseEmailLayout('Email verified', body);
}
