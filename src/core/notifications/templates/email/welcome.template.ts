import { baseEmailLayout } from '../email/base-layout.template';
import { primaryButton } from './components';

export function welcomeEmailTemplate(firstName: string): string {
  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hi ${firstName},</p>
    <p style="margin:0 0 20px;font-size:22px;font-weight:700;color:#0a0a0a;letter-spacing:-0.3px;">Welcome to Deraigo</p>
    <p style="margin:0 0 8px;">Your account has been created successfully. You’re all set to explore premium products and seamless shopping.</p>
    ${primaryButton('Go to your dashboard', 'https://deraigo.com/dashboard')}
    <p style="margin:0;color:#6b7280;font-size:13px;">If you have any questions, our support team is always happy to help.</p>
  `;
  return baseEmailLayout('Welcome to Deraigo', body);
}
