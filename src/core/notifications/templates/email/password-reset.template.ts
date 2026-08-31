import { baseEmailLayout } from './base-layout.template';
import { otpCard } from './components';

export function passwordResetEmailTemplate(
  otp: string,
  ttlSeconds: number,
): string {
  const body = `
    <p style="margin:0 0 6px;font-size:15px;color:#111827;">Hi there,</p>
    <p style="margin:0 0 8px;">We received a request to reset your password. Use the code below to continue:</p>
    ${otpCard(otp)}
    <p style="margin:0 0 8px;">This code will expire in <strong>${ttlSeconds} seconds</strong>.</p>
    <p style="margin:0;color:#6b7280;font-size:13px;">If you did not request a password reset, please secure your account immediately.</p>
  `;
  return baseEmailLayout('Reset your password', body);
}
