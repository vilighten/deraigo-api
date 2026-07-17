import { baseEmailLayout } from './base-layout.template';
import { primaryButton } from './components';

export function welcomeEmailTemplate(firstName: string): string {
  const body = `
    <p style="margin:0 0 16px;">Hi ${firstName},</p>
    <p style="margin:0 0 8px;">Welcome aboard! Your account has been created successfully and you're all set to get started.</p>
    ${primaryButton('Go to your dashboard', 'https://deraigo.com/dashboard')}
    <p style="margin:0;color:#6b7280;">If you have any questions, our support team is happy to help.</p>
  `;
  return baseEmailLayout('Welcome to Deraigo', body);
}
